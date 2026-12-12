"""Rebuild the directional gameplay sheets from the Phase 1 art. Requires Pillow."""
import copy
import json
import math
from pathlib import Path

from PIL import Image, ImageChops, ImageDraw, ImageEnhance, ImageFilter, ImageOps

ROOT = Path(__file__).resolve().parents[1]
SIZE = (148, 112)
SCALE = 4
LARGE = tuple(n * SCALE for n in SIZE)
LOTUS_STEP = 11  # Pixels of travel per run frame, shared by the feet and playback.

# Hip, knee, ankle, toe pivot and the three cutout outlines in the original pose.
LEGS = {
    'black-lotus': [
        ([(236,228),(183,331),(141,435),(155,470)], [
            [(207,215),(263,218),(264,246),(229,294),(203,335),(182,347),(165,337),(168,316),(190,275)],
            [(174,320),(205,316),(199,343),(166,388),(150,442),(129,445),(128,427),(146,361),(157,335)],
            [(129,426),(154,425),(155,438),(161,455),(160,473),(108,474),(113,451),(122,441)]]),
        ([(279,231),(318,331),(337,435),(378,469)], [
            [(263,216),(291,221),(314,251),(332,289),(334,331),(317,343),(303,336),(285,299),(264,263),(257,245)],
            [(310,319),(333,316),(344,342),(357,399),(351,440),(327,444),(313,399),(301,353)],
            [(325,424),(349,422),(354,440),(376,451),(389,464),(386,473),(308,473),(308,455),(316,442)]]),
    ],
    'id-01': [
        ([(205,290),(177,351),(145,428),(194,473)], [
            [(157,270),(184,264),(247,273),(248,299),(231,330),(204,349),(179,354),(155,335),(151,309)],
            [(154,329),(201,322),(218,342),(209,374),(188,400),(179,434),(106,441),(111,412),(117,375),(122,349)],
            [(110,416),(176,413),(184,433),(200,453),(201,481),(85,482),(86,454),(97,438)]]),
        ([(294,287),(326,349),(312,428),(396,471)], [
            [(271,268),(304,265),(328,275),(355,305),(354,332),(336,351),(314,353),(281,342),(262,319),(257,300)],
            [(316,327),(350,321),(369,334),(373,353),(354,382),(357,407),(371,426),(310,444),(278,433),(282,407),(273,390),(281,361)],
            [(282,415),(353,413),(369,425),(392,438),(408,455),(406,480),(266,481),(266,448),(273,430)]]),
    ],
}

def masked(source, outline):
    mask = Image.new('L',source.size)
    ImageDraw.Draw(mask).polygon(outline,fill=255)
    result = source.copy()
    result.putalpha(ImageChops.multiply(source.getchannel('A'),mask))
    return result

def vector(a,b):
    return complex(b[0]-a[0], b[1]-a[1])

def place(part, source_joint, target_joint, rotation):
    # Inverse affine sampling rotates each painted segment about its joint.
    inv = 1/(rotation*SCALE)
    offset = complex(*source_joint) - complex(*target_joint)*SCALE*inv
    return part.transform(LARGE,Image.Transform.AFFINE,
        (inv.real,-inv.imag,offset.real,inv.imag,inv.real,offset.imag),Image.Resampling.BICUBIC)

def leg_art(source, name, side):
    joints,outlines=LEGS[name][side]
    parts=[masked(source, outline) for outline in outlines]
    if side==0:
        # The front-view boot has a foreshortened toe. Use the same model's
        # profile boot for the run, retaining the near leg's thigh and shin.
        foot_joints,foot_outlines=LEGS[name][1]
        parts[2]=masked(source,foot_outlines[2])
    else:
        foot_joints=joints
        for i,part in enumerate(parts):
            alpha=part.getchannel('A')
            parts[i]=ImageEnhance.Brightness(part).enhance(.63 if name=='black-lotus' else .69)
            parts[i].putalpha(alpha)
    return joints,parts,foot_joints[2:]

def draw_leg(art, phase, hip, step, unit, agile):
    joints,parts,(boot_ankle,boot_toe)=art
    # The same toe stays in world space from heel contact through push-off.
    toe_x=[15,15-step,15-2*step,-14,-15,-5,9,18] if agile else [21,21-step,21-2*step,-19,-19,-6,15,27]
    lift=([0,0,0,3,10,15,8,3] if agile else [0,0,0,5,11,15,12,5])[phase]
    angle=([-3,0,20,40,52,43,18,-1] if agile else [-7,0,25,48,54,30,7,-9])[phase]
    turn=complex(math.cos(math.radians(angle)),math.sin(math.radians(angle)))
    foot_scale=unit*(1 if agile else .9)
    foot_vector=vector(boot_ankle,boot_toe)*turn*foot_scale
    ankle=complex(55+toe_x[phase],105-lift)-foot_vector
    # At contact the heel lands first. Register that lowest boot pixel to the deck.
    boot=place(parts[2],boot_ankle,(ankle.real,ankle.imag),turn*foot_scale)
    bottom=boot.getchannel('A').point(lambda a:255 if a>140 else 0).getbbox()[3] / SCALE
    ankle+=complex(0,106-lift-bottom)
    boot=place(parts[2],boot_ankle,(ankle.real,ankle.imag),turn*foot_scale)
    root=complex(*hip); axis=ankle-root
    if agile:
        # Match the two legs in profile despite the foreshortening in the idle art.
        a,b=19,18.5
    else:
        a,b=abs(vector(joints[0],joints[1]))*unit,abs(vector(joints[1],joints[2]))*unit
    length=abs(axis); along=(a*a-b*b+length*length)/(2*length)
    height=math.sqrt(max(0,a*a-along*along))
    knee=root+axis/length*complex(along,-height)
    thigh=place(parts[0],joints[0],hip,(knee-root)/vector(joints[0],joints[1]))
    shin=place(parts[1],joints[1],(knee.real,knee.imag),(ankle-knee)/vector(joints[1],joints[2]))
    shin.alpha_composite(boot);shin.alpha_composite(thigh)
    return shin

def native(im):
    sm=im.resize(SIZE,Image.Resampling.LANCZOS)
    alpha=sm.getchannel('A').point(lambda v:255 if v>=120 else 0)
    rgb=ImageEnhance.Color(sm.convert('RGB')).enhance(1.13)
    rgb=rgb.filter(ImageFilter.UnsharpMask(.8,100,3)).point(lambda v:min(255,round((v/255)**.94*268)))
    clean=Image.new('RGBA',SIZE);clean.paste(rgb,(0,0),alpha)
    return clean

def cut_cell(sheet,row,col):
    x,y=col*SIZE[0],row*SIZE[1]
    return sheet.crop((x,y,x+SIZE[0],y+SIZE[1]))

def run_frames(name,source,body,hands,grip):
    agile=name=='black-lotus'
    unit=.172 if agile else .203
    step=LOTUS_STEP if agile else 12
    hips=(55,56) if agile else (53,58)
    legs=[leg_art(source,name,side) for side in range(2)]
    edge=([(96,63),(64,63),(61,65),(56,66),(52,66),(47,64),(43,62)]
          if agile else [(96,61),(68,61),(62,66),(57,69),(52,67),(48,64),(40,62),(33,61)])
    top=masked(body,[(0,0),(148,0),(148,edge[0][1]),*edge,(0,edge[-1][1])])
    for frame in range(8):
        phase=frame%4
        dy=([0,2,0,-2] if agile else [1,3,1,-1])[phase]
        dx=([1,2,2,1] if agile else [1,1,2,1])[phase]
        pieces=[]
        for side in [0,1]:
            hip=(hips[side]+dx,(64 if agile else 66)+dy)
            pieces.append(draw_leg(legs[side],(frame+side*4)%8,hip,step,unit,agile))
        pieces[1].alpha_composite(pieces[0]); out=native(pieces[1])
        fore=Image.new('RGBA',SIZE)
        def lean(y):
            return dx+round((65-y)*(.091 if agile else .059))
        for y in range(70):
            shift=lean(y)
            strip=top.crop((0,y,148,y+1))
            if agile and y<44:
                # The loose ends of the hair lag the head on impact.
                length=46 if y>36 else 48
                lag=[-2,-1,0,-1][phase]
                out.alpha_composite(strip.crop((0,0,length+1,1)),(shift+lag,y+dy))
                strip=strip.crop((length,0,148,1))
                out.alpha_composite(strip,(shift+length,y+dy))
            else:out.alpha_composite(strip,(shift,y+dy))
            fore.alpha_composite(hands.crop((0,y,148,y+1)),(shift,y+dy))
        yield out,fore,[grip[0]+lean(grip[1]),grip[1]+dy]

def lotus_reverse(body, hand, grip):
    # Work in muzzle-forward coordinates, then turn the finished cel. Seat the
    # right shoulder on the far side and bring the gloved left arm across her ribs.
    gx,gy=grip; sx,sy=gx-28,gy
    arm=masked(body,[(sx-4,sy-2),(sx-2,sy-4),(sx+2,sy-4),(sx+5,sy-2),
                     (gx-4,gy-2),(gx-2,gy-4),(gx+4,gy-4),(gx+4,gy+3),
                     (gx-2,gy+4),(gx-4,gy+2),(sx+5,sy+3),(sx,sy+5),(sx-4,sy+3)])
    clean=body.copy(); clean.paste((0,0,0,0),(0,0),arm.getchannel('A'))
    # Erase the old support glove where it protrudes below the extended arm.
    clean.paste((0,0,0,0),(gx-8,gy+2,gx+5,gy+7))
    far=Image.new('RGBA',SIZE);far.alpha_composite(arm,(5,-2))
    far.alpha_composite(clean)
    d=ImageDraw.Draw(far)
    def poly(pts,color):d.polygon([(sx+x,sy+y) for x,y in pts],fill=color)
    def line(pts,color):d.line([(sx+x,sy+y) for x,y in pts],fill=color)
    # Hair at the nape occludes the root of the far shoulder.
    poly([(-4,-5),(2,-5),(4,-3),(1,1),(-1,5),(-5,7),(-3,2)],'#341522')
    line([(-3,-3),(-1,-3),(2,-5)],'#793044')
    # The foreground arm wears a continuous latex sleeve and a fitted glove.
    poly([(-2,-2),(1,-3),(4,-1),(6,3),(8,7),(11,9),(16,7),(24,2),(27,1),(29,2),(29,4),(24,7),(17,11),(11,14),(7,13),(3,9),(0,5),(-3,2)],'#17111e')
    poly([(-1,-1),(2,-2),(4,1),(6,5),(9,9),(11,11),(8,12),(4,9),(1,5),(-2,1)],'#342331')
    line([(-1,0),(0,-1),(2,-1),(3,1)],'#b39ba9')
    line([(2,3),(4,6),(6,8)],'#765367')
    line([(11,11),(16,10),(21,7),(25,4)],'#604554')
    line([(15,10),(18,8),(20,7)],'#a48594')
    poly([(24,4),(28,1),(29,-1),(32,-1),(33,1),(31,3),(27,5)],'#211724')
    line([(25,4),(28,2),(31,1)],'#836779')
    # A red recessed rail and silver elbow pin remain visible beyond the torso.
    line([(13,-2),(17,-2)],'#6a1e2b')
    line([(14,-2),(16,-2)],'#e64a4b')
    line([(18,-3),(19,-3)],'#d9b8a7')
    new_grip=[gx+5,gy-2]; foreground=Image.new('RGBA',SIZE)
    foreground.alpha_composite(hand,(5,-2))
    return far,foreground,new_grip

def robot_reverse(body,grip):
    # Paint the stencil in reading order on the newly visible chest plate.
    gx,gy=grip
    result=ImageOps.mirror(body)
    x=SIZE[0]-gx-22; y=gy-19
    d=ImageDraw.Draw(result)
    d.rectangle((x,y,x+12,y+4),fill='#34446c')
    for row,bits in enumerate(['1011000011101','1010101010101','1011000011101']):
        for col,bit in enumerate(bits):
            if bit=='1':d.point((x+col,y+row+1),fill='#e8dcbd')
    return result

def bent_leg(art, hip, knee, ankle, pitch, scale):
    """Pose a painted leg. Rotate the boot onto its toe without losing the floor."""
    joints,parts,(heel,_)=art
    turn=scale*complex(math.cos(math.radians(pitch)),math.sin(math.radians(pitch)))
    boot=place(parts[2],heel,(ankle,94),turn)
    bottom=boot.getchannel('A').point(lambda a:255 if a>140 else 0).getbbox()[3]/SCALE
    end=(ankle,94+106-bottom)
    boot=place(parts[2],heel,end,turn)
    shin=place(parts[1],joints[1],knee,vector(knee,end)/vector(joints[1],joints[2]))
    thigh=place(parts[0],joints[0],hip,vector(hip,knee)/vector(joints[0],joints[1]))
    shin.alpha_composite(boot)
    shin.alpha_composite(thigh)
    return shin

def crouch_frames(name,source,body,hands,grip):
    """Three in-betweens, a braced hold and recoil. Work facing right in both views."""
    lotus=name=='black-lotus'
    # Hip travel, rear knee / ankle / boot pitch, front knee. The front sole
    # stays flat. The back heel rises as the weight settles onto the knee.
    poses=(
        [(-1,5, (46,86),34,12, (70,81)),
         (-3,13,(49,92),34,30, (73,80)),
         (-5,20,(52,98),35,47, (73,80)),
         (-6,24,(55,102),36,56,(72,81))]
        if lotus else
        [(-1,4, (39,84),31,8,  (73,79)),
         (-3,10,(41,89),30,22, (75,78)),
         (-5,16,(43,93),29,39, (75,78)),
         (-6,21,(45,97),29,52, (74,79))]
    )
    rear=leg_art(source,name,0)
    front=leg_art(source,name,1)
    # Keep the buckles and distinct knee plates visible under the arms.
    for j,outline in enumerate(LEGS[name][1][1]):
        part=masked(source,outline)
        front[1][j]=ImageEnhance.Brightness(part).enhance(.86 if j<2 else 1)
    edge=([(96,63),(64,63),(61,65),(56,66),(52,66),(47,64),(43,62)]
          if lotus else [(96,61),(68,61),(62,66),(57,69),(52,67),(48,64),(40,62),(33,61)])
    top=masked(body,[(0,0),(148,0),(148,edge[0][1]),*edge,(0,edge[-1][1])])
    if not lotus:
        # Tuck the helmet down between the shoulder plates and bring the
        # forearms up together so the belt and barrel clear the front knee.
        head=masked(top,[(20,0),(90,0),(90,33),(62,33),(54,31),(49,29),(20,28)])
        arms=masked(top,[(19,45),(35,44),(42,49),(53,52),(56,58),(63,58),
                         (67,48),(92,47),(92,63),(21,63)])
        top.paste((0,0,0,0),(0,0),head.getchannel('A'))
        top.paste((0,0,0,0),(0,0),arms.getchannel('A'))
    bases=[]
    for i,(dx,dy,knee,ankle,pitch,lead) in enumerate(poses):
        scale=.172 if lotus else .203
        back=bent_leg(rear,((53 if lotus else 47)+dx,(64 if lotus else 64)+dy),
                      knee,ankle,pitch,scale if lotus else .173)
        fore=bent_leg(front,((58 if lotus else 63)+dx,(64 if lotus else 67)+dy),
                      lead,70 if lotus else 67,0,scale)
        if not lotus:
            # The pelvic linkage is normally hidden behind the hanging forearms.
            joint=ImageDraw.Draw(fore)
            joint.ellipse(tuple(v*SCALE for v in (39+dx,54+dy,64+dx,70+dy)),fill='#161521')
            joint.ellipse(tuple(v*SCALE for v in (41+dx,57+dy,54+dx,70+dy)),fill='#323149')
        fore.alpha_composite(back)
        base=native(fore)
        if lotus and i==3:
            # Round off the knee resting on the ground, including its rim light.
            ink=ImageDraw.Draw(base)
            ink.line((52,104,57,104),fill='#2d1525')
            ink.line((53,105,56,105),fill='#160d19')
            ink.line((55,103,56,104),fill='#ce89a4')
        bases.append(base)

    def pose(i, recoil=0, lift=0):
        dx,dy=poses[i][:2]
        result=bases[i].copy()
        if lotus:
            # Keep the aiming arm level. Let the waist fold forward over the thigh.
            shift=dx+(2,5,8,10)[i]-recoil
            for y in range(67):
                t=max(0,min(1,(y-53)/12))
                x=round(shift*(1-t)+dx*t)
                result.alpha_composite(top.crop((0,y,148,y+1)),(x,y+dy-lift))
            hand_shift=(shift,dy-lift)
        else:
            torso=dx+(1,3,5,6)[i]-recoil//2
            result.alpha_composite(top,(torso,dy-lift))
            result.alpha_composite(head,(torso+(1,2,3,4)[i],dy+(1,2,3,4)[i]-lift))
            hand_shift=(torso+(1,2,3,4)[i]-recoil,dy-(1,3,5,7)[i]-lift)
            result.alpha_composite(arms,hand_shift)
        gloves=Image.new('RGBA',SIZE)
        gloves.alpha_composite(hands,hand_shift)
        return result,gloves,[p+delta for p,delta in zip(grip,hand_shift)]

    rest=pose(3)
    return {
        'duck': [pose(i) for i in range(3)],
        'crouch': [rest,pose(3,lift=1),rest,rest],
        'crouchFire': [pose(3,2,1),pose(3,1),rest]
    }

def add_crouch(name,hero,source,sheets):
    # Start with each direction's own shoulder, hands and chest markings.
    lotus=name=='black-lotus'
    hero['collision']['crouchHeight']=47 if lotus else 58
    for side,facing in hero['facings'].items():
        flip=side=='left'
        layers=sheets[side]
        idle=[cut_cell(layers[key],0,0) for key in ('body','hands')]
        grip=facing['animations']['idle']['grips'][0]
        if flip:
            idle=[ImageOps.mirror(im) for im in idle]
            grip=[SIZE[0]-1-grip[0],grip[1]]
        clips=crouch_frames(name,source,*idle,grip)
        rates={'duck':27 if lotus else 23,'crouch':4,
               'crouchFire':facing['animations']['fire']['fps']}
        for row,(action,frames) in enumerate(clips.items(),5):
            grips=[]
            for col,(body,hand,(gx,gy)) in enumerate(frames):
                if flip:
                    body,hand=ImageOps.mirror(body),ImageOps.mirror(hand)
                    gx=SIZE[0]-1-gx
                pos=(col*SIZE[0],row*SIZE[1])
                layers['body'].paste(body,pos)
                layers['hands'].paste(hand,pos)
                grips.append([gx,gy])
            facing['animations'][action]=dict(row=row,count=len(frames),fps=rates[action],grips=grips)

def build():
    path=ROOT/'js/data/assets.json'; manifest=json.loads(path.read_text())
    for name,hero in manifest['heroes'].items():
        right=hero['facings']['right']
        body=Image.open(ROOT/right['body']); hand=Image.open(ROOT/right['hands'])
        source=Image.open(ROOT/f'art-source/{name}-poses.png').crop((0,0,512,512))
        base_grip=right['animations']['idle']['grips'][0]
        # Rebuild the legacy row without overwriting the separate run-v2 atlas metadata.
        external_run={side:f['animations']['run'] for side,f in hero['facings'].items()
                      if 'sheet' in f['animations']['run']}
        if external_run:
            right['animations']['run']={'row':1}
        run=list(run_frames(name,source,cut_cell(body,0,0),cut_cell(hand,0,0),base_grip))
        stride=LOTUS_STEP*8 if name=='black-lotus' else 96
        right['animations']['run'].update(count=8,stride=stride,
            fps=(219 if name=='black-lotus' else 171)*8/stride,grips=[r[2] for r in run])
        left=copy.deepcopy(right)
        # The independent slide atlas has its own left-facing row and grips.
        if 'slide' in right['animations']:
            left['animations']['slide']=hero['facings']['left']['animations']['slide']
        hero['facings']['left']=left
        left['footAnchor']=[SIZE[0]-1-manifest['footAnchor'][0],manifest['footAnchor'][1]]
        for layer in ('body','hands'):left[layer]=right[layer].replace('right-','left-')
        sheets={f:{l:Image.new('RGBA',(SIZE[0]*8,SIZE[1]*8)) for l in ('body','hands')} for f in ('right','left')}
        for action in ('idle','run','jump','fall','fire'):
            clip=right['animations'][action]
            row=clip['row']
            for col in range(clip['count']):
                b,h,g=run[col] if action=='run' else (cut_cell(body,row,col),cut_cell(hand,row,col),clip['grips'][col])
                pos=(col*SIZE[0],row*SIZE[1])
                sheets['right']['body'].paste(b,pos);sheets['right']['hands'].paste(h,pos)
                if name=='black-lotus':
                    b,h,g=lotus_reverse(b,h,g);b=ImageOps.mirror(b)
                else:b=robot_reverse(b,g)
                sheets['left']['body'].paste(b,pos);sheets['left']['hands'].paste(ImageOps.mirror(h),pos)
                left['animations'][action]['grips'][col]=[SIZE[0]-1-g[0],g[1]]
        for side,clip in external_run.items():
            hero['facings'][side]['animations']['run']=clip
        add_crouch(name,hero,source,sheets)
        for facing,layers in sheets.items():
            for layer,sheet in layers.items():sheet.save(ROOT/hero['facings'][facing][layer],optimize=True)
    path.write_text(json.dumps(manifest,indent=2)+'\n',encoding='utf-8')

if __name__=='__main__':build()
