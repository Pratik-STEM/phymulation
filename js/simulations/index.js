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
import { class8ForcesFrictionModule } from './class8ForcesFriction.js';
import { class9MotionGraphsModule } from './class9MotionGraphs.js';
import { class9ForcesMomentumModule } from './class9ForcesMomentum.js';
import { class9WorkEnergyMachinesModule } from './class9WorkEnergyMachines.js';
import { class9MeasurementsPendulumModule } from './class9MeasurementsPendulum.js';

// Fluid Mechanics
import { fluidBernoulliVenturiModule } from './fluidBernoulliVenturi.js';
import { fluidViscousShearModule } from './fluidViscousShear.js';
import { fluidHydrostaticsTorricelliModule } from './fluidHydrostaticsTorricelli.js';
import { fluidKarmanVortexModule } from './fluidKarmanVortex.js';
import { fluidMagnusPotentialModule } from './fluidMagnusPotential.js';
import { fluidShallowWaterModule } from './fluidShallowWater.js';
import { class8PressureWindsModule } from './class8PressureWinds.js';
import { class8DensityFloatationModule } from './class8DensityFloatation.js';
import { class9BuoyancyArchimedesModule } from './class9BuoyancyArchimedes.js';

// Electrodynamics, Quantum, Optics, Thermo, Relativity
import { electrodynamicsModule } from './electrodynamics.js';
import { electrodynamicsFieldsInductionModule } from './electrodynamicsFieldsInduction.js';
import { class8ElectromagnetHeatingModule } from './class8ElectromagnetHeating.js';
import { class8ElectrostaticsModule } from './class8Electrostatics.js';
import { class10DcCircuitsModule } from './class10DcCircuits.js';
import { class10MagneticEffectsModule } from './class10MagneticEffects.js';
import { quantumOrbitalsModule } from './quantumOrbitals.js';
import { class9AtomicModelsModule } from './class9AtomicModels.js';
import { class10RadioactivityModule } from './class10Radioactivity.js';
import { opticsDoubleSlitModule } from './opticsDoubleSlit.js';
import { opticsLensesMirrorsModule } from './opticsLensesMirrors.js';
import { opticsStandingWavesDopplerModule } from './opticsStandingWavesDoppler.js';
import { class8LightOpticsModule } from './class8LightOptics.js';
import { class8SoundLabModule } from './class8SoundLab.js';
import { class9SoundWavesModule } from './class9SoundWaves.js';
import { class10LightOpticsModule } from './class10LightOptics.js';
import { class10EyeDispersionModule } from './class10EyeDispersion.js';
import { thermoIdealGasModule } from './thermoIdealGas.js';
import { class8MatterParticlesModule } from './class8MatterParticles.js';
import { class9ThermalExpansionModule } from './class9ThermalExpansion.js';
import { class10CalorimetryModule } from './class10Calorimetry.js';
import { relativityGeodesicsModule } from './relativityGeodesics.js';
import { class8SkyAstronomyModule } from './class8SkyAstronomy.js';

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
  registry.register(class8ForcesFrictionModule);
  registry.register(class9MotionGraphsModule);
  registry.register(class9ForcesMomentumModule);
  registry.register(class9WorkEnergyMachinesModule);
  registry.register(class9MeasurementsPendulumModule);

  // Fluid Mechanics
  registry.register(fluidBernoulliVenturiModule);
  registry.register(fluidViscousShearModule);
  registry.register(fluidHydrostaticsTorricelliModule);
  registry.register(fluidKarmanVortexModule);
  registry.register(fluidMagnusPotentialModule);
  registry.register(fluidShallowWaterModule);
  registry.register(class8PressureWindsModule);
  registry.register(class8DensityFloatationModule);
  registry.register(class9BuoyancyArchimedesModule);

  // Electrodynamics, Quantum, Optics, Thermo, Relativity
  registry.register(electrodynamicsModule);
  registry.register(electrodynamicsFieldsInductionModule);
  registry.register(class8ElectromagnetHeatingModule);
  registry.register(class8ElectrostaticsModule);
  registry.register(class10DcCircuitsModule);
  registry.register(class10MagneticEffectsModule);
  registry.register(quantumOrbitalsModule);
  registry.register(class9AtomicModelsModule);
  registry.register(class10RadioactivityModule);
  registry.register(opticsDoubleSlitModule);
  registry.register(opticsLensesMirrorsModule);
  registry.register(opticsStandingWavesDopplerModule);
  registry.register(class8LightOpticsModule);
  registry.register(class8SoundLabModule);
  registry.register(class9SoundWavesModule);
  registry.register(class10LightOpticsModule);
  registry.register(class10EyeDispersionModule);
  registry.register(thermoIdealGasModule);
  registry.register(class8MatterParticlesModule);
  registry.register(class9ThermalExpansionModule);
  registry.register(class10CalorimetryModule);
  registry.register(relativityGeodesicsModule);
  registry.register(class8SkyAstronomyModule);

  return registry;
}
