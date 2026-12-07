/**
 * @module    monsters-data
 * @summary   Curated D&D 3.5e RAW (Monster Manual I / SRD 3.5e) creature presets for the Encounter Builder.
 * @exports   MONSTER_PRESETS
 */

export const MONSTER_PRESETS = [
  { id: 'kobold', name: 'Kobold', cr: '1/4', size: 'Small', creatureType: 'Humanoid', hp: 4, ac: 15, acTouch: 12, acFlat: 14, fort: 2, ref: 1, wil: -1, init: 1, speed: 30, notes: 'Spear +1 (1d6-1) or Sling +3 (1d3-1); Darkvision 60 ft.' },
  { id: 'goblin', name: 'Goblin', cr: '1/3', size: 'Small', creatureType: 'Humanoid', hp: 5, ac: 15, acTouch: 12, acFlat: 14, fort: 3, ref: 1, wil: -1, init: 1, speed: 30, notes: 'Morningstar +2 (1d6) or Javelin +3 (1d4); Darkvision 60 ft.' },
  { id: 'skeleton_human', name: 'Human Warrior Skeleton', cr: '1/3', size: 'Medium', creatureType: 'Undead', hp: 6, ac: 15, acTouch: 11, acFlat: 14, fort: 0, ref: 1, wil: 2, init: 5, speed: 30, notes: 'DR 5/bludgeoning; Immunity to cold; Scimitar +1 (1d6+1).' },
  { id: 'orc', name: 'Orc Warrior', cr: '1/2', size: 'Medium', creatureType: 'Humanoid', hp: 5, ac: 13, acTouch: 10, acFlat: 13, fort: 3, ref: 0, wil: -2, init: 0, speed: 30, notes: 'Falchion +4 (2d4+4, 18-20/x2); Darkvision 60 ft., Light Sensitivity.' },
  { id: 'zombie_human', name: 'Human Commoner Zombie', cr: '1/2', size: 'Medium', creatureType: 'Undead', hp: 16, ac: 11, acTouch: 9, acFlat: 11, fort: 0, ref: -1, wil: 3, init: -1, speed: 30, notes: 'Single Actions Only; DR 5/slashing; Slam +2 (1d6+1).' },
  { id: 'hobgoblin', name: 'Hobgoblin', cr: '1/2', size: 'Medium', creatureType: 'Humanoid', hp: 6, ac: 15, acTouch: 11, acFlat: 14, fort: 4, ref: 1, wil: -1, init: 1, speed: 30, notes: 'Longsword +2 (1d8+1); Darkvision 60 ft.' },
  { id: 'wolf', name: 'Wolf', cr: '1', size: 'Medium', creatureType: 'Animal', hp: 13, ac: 14, acTouch: 12, acFlat: 12, fort: 5, ref: 5, wil: 1, init: 2, speed: 50, notes: 'Bite +3 (1d6+1 plus Trip); Scent.' },
  { id: 'gnoll', name: 'Gnoll', cr: '1', size: 'Medium', creatureType: 'Humanoid', hp: 11, ac: 15, acTouch: 10, acFlat: 15, fort: 4, ref: 0, wil: 0, init: 0, speed: 30, notes: 'Battleaxe +3 (1d8+2) or Shortbow +1 (1d6); Darkvision 60 ft.' },
  { id: 'ghoul', name: 'Ghoul', cr: '1', size: 'Medium', creatureType: 'Undead', hp: 13, ac: 14, acTouch: 12, acFlat: 12, fort: 0, ref: 2, wil: 5, init: 2, speed: 30, notes: 'Bite +2 (1d6+1 plus Paralysis) & 2 Claws +0 (1d3).' },
  { id: 'bugbear', name: 'Bugbear', cr: '2', size: 'Medium', creatureType: 'Humanoid', hp: 16, ac: 17, acTouch: 11, acFlat: 16, fort: 2, ref: 4, wil: 1, init: 1, speed: 30, notes: 'Morningstar +5 (1d8+2); Darkvision 60 ft., Scent.' },
  { id: 'lizardfolk', name: 'Lizardfolk', cr: '1', size: 'Medium', creatureType: 'Humanoid', hp: 11, ac: 15, acTouch: 10, acFlat: 15, fort: 1, ref: 3, wil: 0, init: 0, speed: 30, notes: '2 Claws +2 (1d4+1) & Bite +0 (1d4); Hold Breath.' },
  { id: 'ogre', name: 'Ogre', cr: '3', size: 'Large', creatureType: 'Giant', hp: 29, ac: 16, acTouch: 8, acFlat: 16, fort: 6, ref: 0, wil: 1, init: -1, speed: 40, notes: 'Greatclub +8 (2d8+7); Reach 10 ft.; Darkvision 60 ft.' },
  { id: 'wight', name: 'Wight', cr: '3', size: 'Medium', creatureType: 'Undead', hp: 26, ac: 15, acTouch: 11, acFlat: 14, fort: 1, ref: 2, wil: 5, init: 1, speed: 30, notes: 'Slam +3 (1d4+1 plus Energy Drain, DC 14).' },
  { id: 'owlbear', name: 'Owlbear', cr: '4', size: 'Large', creatureType: 'Magical Beast', hp: 52, ac: 15, acTouch: 10, acFlat: 14, fort: 9, ref: 5, wil: 2, init: 1, speed: 30, notes: '2 Claws +9 (1d6+5) & Bite +4 (1d8+2); Improved Grab.' },
  { id: 'gargoyle', name: 'Gargoyle', cr: '4', size: 'Medium', creatureType: 'Monstrous Humanoid', hp: 37, ac: 16, acTouch: 12, acFlat: 14, fort: 5, ref: 6, wil: 4, init: 2, speed: 40, notes: 'Fly 60 ft.; DR 10/magic; 2 Claws +6 (1d4+2), Bite +4 (1d6+1), Gore +4 (1d6+1).' },
  { id: 'troll', name: 'Troll', cr: '5', size: 'Large', creatureType: 'Giant', hp: 63, ac: 16, acTouch: 11, acFlat: 14, fort: 11, ref: 4, wil: 3, init: 2, speed: 30, notes: 'Regeneration 5 (fire/acid); 2 Claws +9 (1d6+6), Bite +4 (1d6+3); Rend 2d6+9.' },
  { id: 'wraith', name: 'Wraith', cr: '5', size: 'Medium', creatureType: 'Undead (Incorporeal)', hp: 32, ac: 15, acTouch: 15, acFlat: 12, fort: 1, ref: 4, wil: 6, init: 7, speed: 60, notes: 'Fly 60 ft. (good); Incorporeal; Touch +5 (1d4 plus 1d6 Con drain).' },
  { id: 'hill_giant', name: 'Hill Giant', cr: '7', size: 'Large', creatureType: 'Giant', hp: 102, ac: 20, acTouch: 8, acFlat: 20, fort: 12, ref: 3, wil: 4, init: -1, speed: 40, notes: 'Greatclub +16/+11 (2d8+10); Rock Throwing +8 (2d6+7).' },
  { id: 'young_red_dragon', name: 'Young Red Dragon', cr: '7', size: 'Medium', creatureType: 'Dragon (Fire)', hp: 115, ac: 21, acTouch: 10, acFlat: 21, fort: 11, ref: 8, wil: 9, init: 0, speed: 40, notes: 'Fly 150 ft. (poor); Breath Weapon 6d10 Fire (DC 19); Immunity to Fire.' },
  { id: 'frost_giant', name: 'Frost Giant', cr: '9', size: 'Large', creatureType: 'Giant (Cold)', hp: 133, ac: 21, acTouch: 8, acFlat: 21, fort: 14, ref: 3, wil: 6, init: -1, speed: 40, notes: 'Greataxe +18/+13 (3d6+13); Immunity to Cold.' },
];
