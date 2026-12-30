declare module '*/encounter-samples.js' {
  type SamplePC = Partial<import('./combat').Combatant> & { name: string };
  const aranisSample: SamplePC;
  const wizardLvl10Sample: SamplePC;
  const rangerLvl10Sample: SamplePC;
  const paladinLvl10Sample: SamplePC;
  const arcaneTricksterLvl11Sample: SamplePC;
  const spellwarpSniperLvl10Sample: SamplePC;
  const battleTricksterLvl13Sample: SamplePC;
  const alchemistSavantLvl9Sample: SamplePC;
  
  export {
    aranisSample,
    wizardLvl10Sample,
    rangerLvl10Sample,
    paladinLvl10Sample,
    arcaneTricksterLvl11Sample,
    spellwarpSniperLvl10Sample,
    battleTricksterLvl13Sample,
    alchemistSavantLvl9Sample
  };
}
