// The eight fictional clubs of the Floodlight Cup: names, kits, styles.
// Every club is invented for this game; kits are drawn from these colours.

export const CLUBS = [
  { name: 'HARBOUR LIGHTS', short: 'HAR', town: 'Port Sable', style: 'PRESSING', rating: 82,
    kit: { shirt: '#e63b2e', trim: '#ffffff', shorts: '#ffffff', socks: '#e63b2e', pattern: 'stripes' },
    motto: 'We press until the lamps buzz.' },
  { name: 'NORTHFIELD UTD', short: 'NOR', town: 'Northfield', style: 'POSSESSION', rating: 84,
    kit: { shirt: '#1d4ed8', trim: '#facc15', shorts: '#f8fafc', socks: '#1d4ed8', pattern: 'sash' },
    motto: 'The ball does the running.' },
  { name: 'EMBER CITY', short: 'EMB', town: 'Ashford', style: 'COUNTER', rating: 80,
    kit: { shirt: '#f97316', trim: '#111827', shorts: '#111827', socks: '#f97316', pattern: 'plain' },
    motto: 'Three passes and a fire alarm.' },
  { name: 'REAL VERDANT', short: 'VER', town: 'Verdant', style: 'POSSESSION', rating: 83,
    kit: { shirt: '#16a34a', trim: '#fef08a', shorts: '#14532d', socks: '#fef08a', pattern: 'hoops' },
    motto: 'Green as the pitch, twice as patient.' },
  { name: 'KINGSBRIDGE', short: 'KIN', town: 'Kingsbridge', style: 'DIRECT', rating: 79,
    kit: { shirt: '#7c3aed', trim: '#ffffff', shorts: '#ffffff', socks: '#7c3aed', pattern: 'halves' },
    motto: 'Long ball, loud crowd, no apologies.' },
  { name: 'ATLETICO BRINE', short: 'BRI', town: 'Brinehaven', style: 'PRESSING', rating: 81,
    kit: { shirt: '#0ea5e9', trim: '#0c2d48', shorts: '#0c2d48', socks: '#0ea5e9', pattern: 'stripes' },
    motto: 'Salt in the air, studs in the turf.' },
  { name: 'WANDERERS 09', short: 'WAN', town: 'Millbrook', style: 'COUNTER', rating: 78,
    kit: { shirt: '#f8fafc', trim: '#111827', shorts: '#111827', socks: '#f8fafc', pattern: 'sash' },
    motto: 'Founded on a night train, still travelling.' },
  { name: 'GOLDEN HOUR FC', short: 'GOL', town: 'Solmere', style: 'DIRECT', rating: 85,
    kit: { shirt: '#eab308', trim: '#7c2d12', shorts: '#7c2d12', socks: '#eab308', pattern: 'plain' },
    motto: 'We only play after dark, beautifully.' },
];

// 7v7 shape: keeper + 2-3-1. Positions are fractions of the pitch,
// x measured from own goal (0) to the far goal (1).
export const FORMATION = [
  { role: 'GK', x: 0.035, y: 0.50, pace: 0.82 },
  { role: 'LB', x: 0.20, y: 0.20, pace: 0.94 },
  { role: 'RB', x: 0.20, y: 0.80, pace: 0.94 },
  { role: 'CM', x: 0.38, y: 0.50, pace: 0.92 },
  { role: 'LM', x: 0.44, y: 0.16, pace: 1.0 },
  { role: 'RM', x: 0.44, y: 0.84, pace: 1.0 },
  { role: 'ST', x: 0.58, y: 0.50, pace: 1.04 },
];

export const SURNAMES = [
  'Vane', 'Okafor', 'Lindqvist', 'Marsh', 'Iversen', 'Costa', 'Bell',
  'Rook', 'Hale', 'Petrov', 'Sarr', 'Moss', 'Ferro', 'Quill',
  'Ashby', 'Nordin', 'Vale', 'Kestrel', 'Bram', 'Osei', 'Lark',
];
