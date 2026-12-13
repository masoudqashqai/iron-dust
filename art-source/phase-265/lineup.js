// Static rear A studies. D and S share the approved silhouette.
// In the two compact studies both gloves belong to the far layer.
// The near shoulder disk overlaps the lower edge of the prop.
import {rearMaster,hands} from './masters.js';

// Rear view shared by both travel directions. The part curves away from
// the light. The locks open out only below the raised left shoulder.
export function sweptHair(draw){
  draw(-7,25,
    '.....H0HH...',
    '...HMNdeTLH.',
    '..HNULKJMPNH',
    '..LMKJNKHLPL',
    '..KJKPTUMHKH',
    '..HLPdULHJMH',
    '..KNULKHHKNH',
    '..LMKHJKLMKH',
    '.cKKJKNMLHJd',
    '.8HMJNTPLHH8',
    '.HKLNUPKJKMH',
    '.HMNMKHHJLNH');
  draw(-20,37,
    '............HKNMLKHLMPPKH',
    '.........HHKMMLHHKNNLMLJH',
    '......H.HLMLKHJKMUTLJHKKH',
    '.....HMLMPKHHHLPUNKHJLMLH',
    '.....HKKLJHJKNPMLJHHKPNKH',
    '......HHHKNPNLKJHKLNNMKJH',
    '...HHKMPTdPLJHHKLMMLKJHH.',
    '..HNPTNMLKJHHJKNPKJHHKLH.',
    '.HPLKJKKHHJKLPPNLHJKMMLH.',
    '.MKH.HHHHKMPTMKJHHKPNKH..',
    '.HH....HKNMMLJHHKMMJLJH..',
    '..H...HMMKJHHKLMMLHJHKH..',
    '....HKPLJHHKMPNLHHKKHHKH.',
    '....LNMKH.HLMLKHHKMH..HH.',
    '....KLJH..HMKHH.HLMH.....',
    '.....LKH..HKH...HKLH.....',
    '......HHH.HJH....HKJH....',
    '...........KH.....HHH....',
    '............HH...........');
}

function compact(draw){
  // The sleeve folds back on itself just left of the crown.
  draw(-13,18,
    '............00000',
    '.........000576410',
    '.......00578743210',
    '......04788642100',
    '.....0577653100',
    '....046753210',
    '...03653410',
    '...0137620',
    '..0142510',
    '..0256310',
    '..0164310',
    '.01375210',
    '.0387420',
    '.0176420',
    '.0145310',
    '.0134210',
    '.0124310',
    '.0145210',
    '.01564310',
    '.016753210',
    '.037632110',
    '.014431110',
    '..01355310',
    '...0124510',
    '....01110');
  draw(-1,17,
    '...00110',
    '..0378860',
    '.01764210',
    '046431760',
    '026564710',
    '01247310',
    '..01210');

  // Shadow across the inside of the folded cybernetic arm.
  draw(9,38,
    '..00110',
    '.01xx710',
    '018xsw610',
    '01wzrrx10',
    '01xysrw20',
    '.08zsrw10',
    '..0ysrvx10',
    '..018srw60',
    '...03xwx10',
    '....01110');
  draw(9,34,
    '..01478510',
    '...01376210',
    '....01378410',
    '....01687610',
    '.....0376510',
    '.....0145410',
    '.....0134310',
    '......024410',
    '......0x8yw0',
    '.....01xw1x0',
    '.....08srvw0',
    '.....0wrsx10',
    '.....038x10',
    '......010');
  draw(6,31,
    '....0110',
    '...0x8x40',
    '..07647w0',
    '.0471x610',
    '037643410',
    '015467210',
    '.01355740',
    '..0124310');
}

function crimson(draw){
  draw(-13,17,
    '.............00000',
    '...........00576V10',
    '.........0058874M10',
    '.......005788653M0',
    '......0477754320',
    '.....0576543100',
    '....047542210',
    '...03632410',
    '...0156430',
    '..01325710',
    '..0256440',
    '..0164320',
    '.01587310',
    '.0177420',
    '.0165310',
    '.0154210',
    '.0134210',
    '.0124310',
    '.01345210',
    '.01564310',
    '.016753210',
    '.037632110',
    '.014431110',
    '..01355310',
    '...0124510',
    '....01110');
  draw(0,17,
    '...00010',
    '..05787V0',
    '.01784M0',
    '056356N0',
    '017642M0',
    '.03557V0',
    '..01110');

  draw(9,37,
    '...00110',
    '..07xy710',
    '.08zsrx10',
    '0xysrrw10',
    '08zsrwx40',
    '01xsrrxw10',
    '.0ysrrw410',
    '..08srwx40',
    '...03vwx10',
    '....01110');
  draw(10,33,
    '..0N468410',
    '...0M37810',
    '...0N598610',
    '....0P48710',
    '....0M67510',
    '.....0145420',
    '.....0135410',
    '.....0214310',
    '.....0x8yw10',
    '.....08w1xx0',
    '.....0xsrw60',
    '.....0wrrv40',
    '.....038wx0',
    '......0110');
  draw(6,30,
    '....0010',
    '...0x8x40',
    '..0P547w0',
    '.0V36x610',
    '0z7164810',
    '0M6573410',
    '.01456710',
    '...0135210',
    '....01110');
}

export function drawStudy(body,front,category){
  if(category==='D'||category==='S'){
    rearMaster(body,undefined,body,sweptHair);
    return hands(front,'A');
  }
  if(category==='M'){
    rearMaster(body,compact,front,sweptHair);
    return [63,30];
  }
  if(category==='E'){
    rearMaster(body,crimson,front,sweptHair);
    return [63,29];
  }
  throw Error('Unknown Lotus study '+category);
}
