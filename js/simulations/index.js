import { registry } from '../core/registry.js?v=13';

// Mathematical Physics
import { mathFourierHarmonicsModule } from './mathFourierHarmonics.js';
import { mathComplexConformalModule } from './mathComplexConformal.js';
import { mathVectorCalculusModule } from './mathVectorCalculus.js';
import { mathSpecialFunctionsModule } from './mathSpecialFunctions.js';
import { mathDynamicalEigensystemsModule } from './mathDynamicalEigensystems.js';

// Classical Mechanics (UG & PG)
import { classicalMechanicsModule } from './classicalMechanics.js';
import { classicalCoupledOscillatorsModule } from './classicalCoupledOscillators.js';
import { classicalRigidBodyTopModule } from './classicalRigidBodyTop.js';
import { classicalCoriolisFoucaultModule } from './classicalCoriolisFoucault.js';
import { classicalCentralForceModule } from './classicalCentralForce.js';
import { classicalHamiltonianLiouvilleModule } from './classicalHamiltonianLiouville.js';
import { classicalBrachistochroneModule } from './classicalBrachistochrone.js';
import { classicalThreeBodyModule } from './classicalThreeBody.js';
import { classicalNewtonCollisionsModule } from './classicalNewtonCollisions.js';

// Fluid Mechanics
import { fluidBernoulliVenturiModule } from './fluidBernoulliVenturi.js';
import { fluidViscousShearModule } from './fluidViscousShear.js';
import { fluidHydrostaticsTorricelliModule } from './fluidHydrostaticsTorricelli.js';
import { fluidKarmanVortexModule } from './fluidKarmanVortex.js';
import { fluidMagnusPotentialModule } from './fluidMagnusPotential.js';
import { fluidShallowWaterModule } from './fluidShallowWater.js';

// Electrodynamics, Quantum, Optics, Thermo, Relativity
import { electrodynamicsModule } from './electrodynamics.js';
import { electrodynamicsFieldsInductionModule } from './electrodynamicsFieldsInduction.js';
import { quantumOrbitalsModule } from './quantumOrbitals.js';
import { opticsDoubleSlitModule } from './opticsDoubleSlit.js';
import { opticsLensesMirrorsModule } from './opticsLensesMirrors.js';
import { opticsStandingWavesDopplerModule } from './opticsStandingWavesDoppler.js';
import { thermoIdealGasModule } from './thermoIdealGas.js';
import { relativityGeodesicsModule } from './relativityGeodesics.js';

export function registerAllSimulations() {
  // Mathematical Physics
  registry.register(mathFourierHarmonicsModule);
  registry.register(mathComplexConformalModule);
  registry.register(mathVectorCalculusModule);
  registry.register(mathSpecialFunctionsModule);
  registry.register(mathDynamicalEigensystemsModule);

  // Classical Mechanics (UG/PG complete suite)
  registry.register(classicalMechanicsModule);
  registry.register(classicalCoupledOscillatorsModule);
  registry.register(classicalRigidBodyTopModule);
  registry.register(classicalCoriolisFoucaultModule);
  registry.register(classicalCentralForceModule);
  registry.register(classicalHamiltonianLiouvilleModule);
  registry.register(classicalBrachistochroneModule);
  registry.register(classicalThreeBodyModule);
  registry.register(classicalNewtonCollisionsModule);

  // Fluid Mechanics
  registry.register(fluidBernoulliVenturiModule);
  registry.register(fluidViscousShearModule);
  registry.register(fluidHydrostaticsTorricelliModule);
  registry.register(fluidKarmanVortexModule);
  registry.register(fluidMagnusPotentialModule);
  registry.register(fluidShallowWaterModule);

  // Electrodynamics, Quantum, Optics, Thermo, Relativity
  registry.register(electrodynamicsModule);
  registry.register(electrodynamicsFieldsInductionModule);
  registry.register(quantumOrbitalsModule);
  registry.register(opticsDoubleSlitModule);
  registry.register(opticsLensesMirrorsModule);
  registry.register(opticsStandingWavesDopplerModule);
  registry.register(thermoIdealGasModule);
  registry.register(relativityGeodesicsModule);

  return registry;
}
