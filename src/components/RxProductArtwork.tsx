import React from 'react';
import type { FleetVehicleType, ProductId, RawMaterialId } from '../data/productionMarket';
import type { ShopCategory } from '../data/evolutionAndShop';

/**
 * Architectural brushed-brass corner brackets for Obsidian & Brass modal frames & hero cards.
 */
export const RxFrameCorners: React.FC<{
  colorClass?: string;
  sizeClass?: string;
}> = ({ colorClass = 'border-[#E6BE73]/70', sizeClass = 'w-3.5 h-3.5' }) => (
  <>
    <span
      aria-hidden="true"
      className={`rx-corner pointer-events-none absolute top-1.5 left-1.5 ${sizeClass} border-t-2 border-l-2 rounded-tl-[4px] ${colorClass} z-30`}
    />
    <span
      aria-hidden="true"
      className={`rx-corner pointer-events-none absolute top-1.5 right-1.5 ${sizeClass} border-t-2 border-r-2 rounded-tr-[4px] ${colorClass} z-30`}
    />
    <span
      aria-hidden="true"
      className={`rx-corner pointer-events-none absolute bottom-1.5 left-1.5 ${sizeClass} border-b-2 border-l-2 rounded-bl-[4px] ${colorClass} z-30`}
    />
    <span
      aria-hidden="true"
      className={`rx-corner pointer-events-none absolute bottom-1.5 right-1.5 ${sizeClass} border-b-2 border-r-2 rounded-br-[4px] ${colorClass} z-30`}
    />
  </>
);

/**
 * Bespoke isometric 3D hardware icons for the 4 RXHQ production lines.
 * Crisp vector artwork at every DPI with zero external bundle weight.
 */
export const RxProductArtwork: React.FC<{
  productId: ProductId;
  className?: string;
}> = ({ productId, className = 'w-14 h-14' }) => {
  if (productId === 'ai_chip') {
    return (
      <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
        <defs>
          <radialGradient id="rxChipGlow" cx="50%" cy="50%" r="52%">
            <stop offset="0%" stopColor="#34D399" stopOpacity="0.42" />
            <stop offset="100%" stopColor="#110E0B" stopOpacity="0" />
          </radialGradient>
          <linearGradient id="rxChipTop" x1="12" y1="12" x2="52" y2="52" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#26221C" />
            <stop offset="100%" stopColor="#12100C" />
          </linearGradient>
          <linearGradient id="rxChipCore" x1="20" y1="20" x2="44" y2="44" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#6EE7B7" />
            <stop offset="100%" stopColor="#10B981" />
          </linearGradient>
        </defs>
        <circle cx="32" cy="32" r="28" fill="url(#rxChipGlow)" />
        {/* Brass circuit pins */}
        <g stroke="#E6BE73" strokeWidth="2.2" strokeLinecap="round" opacity="0.85">
          <path d="M22 10V16M32 8V16M42 10V16" />
          <path d="M22 48V54M32 48V56M42 48V54" />
          <path d="M10 22H16M8 32H16M10 42H16" />
          <path d="M48 22H54M48 32H56M48 42H54" />
        </g>
        {/* Outer brushed brass bevel */}
        <rect x="15" y="15" width="34" height="34" rx="7" fill="url(#rxChipTop)" stroke="#D6A85A" strokeWidth="1.8" />
        <rect x="19.5" y="19.5" width="25" height="25" rx="4.5" stroke="#34D399" strokeOpacity="0.45" strokeWidth="1.2" />
        {/* Glowing emerald silicon die */}
        <rect x="23" y="23" width="18" height="18" rx="3" fill="url(#rxChipCore)" />
        <path d="M27 32H37M32 27V37" stroke="#062217" strokeWidth="2" strokeLinecap="round" />
        <circle cx="32" cy="32" r="2.2" fill="#ECFDF5" />
      </svg>
    );
  }

  if (productId === 'creative_pack') {
    return (
      <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
        <defs>
          <radialGradient id="rxCreativeGlow" cx="50%" cy="50%" r="52%">
            <stop offset="0%" stopColor="#A78BFA" stopOpacity="0.44" />
            <stop offset="100%" stopColor="#110E0B" stopOpacity="0" />
          </radialGradient>
          <linearGradient id="rxHoloFace" x1="16" y1="14" x2="48" y2="50" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#C4B5FD" />
            <stop offset="55%" stopColor="#8B5CF6" />
            <stop offset="100%" stopColor="#4C1D95" />
          </linearGradient>
        </defs>
        <circle cx="32" cy="32" r="28" fill="url(#rxCreativeGlow)" />
        {/* Layered creative studio holo cards */}
        <rect x="12" y="21" width="28" height="24" rx="5" transform="rotate(-10 12 21)" fill="#1E1828" stroke="#D6A85A" strokeWidth="1.5" />
        <rect x="20" y="15" width="30" height="28" rx="5.5" fill="url(#rxHoloFace)" stroke="#EDE9FE" strokeOpacity="0.5" strokeWidth="1.3" />
        {/* Golden spark prism */}
        <path d="M35 21L37.4 27.1L43.5 29.5L37.4 31.9L35 38L32.6 31.9L26.5 29.5L32.6 27.1L35 21Z" fill="#FEF3C7" />
        {/* Color swatches strip */}
        <circle cx="24" cy="48" r="3.2" fill="#F472B6" />
        <circle cx="32" cy="49.5" r="3.2" fill="#34D399" />
        <circle cx="40" cy="48" r="3.2" fill="#FBBF24" />
      </svg>
    );
  }

  if (productId === 'voxel_core') {
    return (
      <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
        <defs>
          <radialGradient id="rxVoxelGlow" cx="50%" cy="50%" r="52%">
            <stop offset="0%" stopColor="#F59E0B" stopOpacity="0.46" />
            <stop offset="100%" stopColor="#110E0B" stopOpacity="0" />
          </radialGradient>
          <linearGradient id="rxCubeTop" x1="16" y1="12" x2="48" y2="28" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#FDE68A" />
            <stop offset="100%" stopColor="#F59E0B" />
          </linearGradient>
          <linearGradient id="rxCubeLeft" x1="14" y1="24" x2="32" y2="54" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#B45309" />
            <stop offset="100%" stopColor="#451A03" />
          </linearGradient>
          <linearGradient id="rxCubeRight" x1="32" y1="24" x2="50" y2="54" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#D97706" />
            <stop offset="100%" stopColor="#78350F" />
          </linearGradient>
        </defs>
        <circle cx="32" cy="32" r="28" fill="url(#rxVoxelGlow)" />
        {/* Isometric Voxel Cube */}
        <polygon points="32,10 50,20.5 32,31 14,20.5" fill="url(#rxCubeTop)" stroke="#FEF3C7" strokeWidth="1.2" strokeLinejoin="round" />
        <polygon points="14,20.5 32,31 32,52 14,41.5" fill="url(#rxCubeLeft)" stroke="#F59E0B" strokeOpacity="0.6" strokeWidth="1.2" strokeLinejoin="round" />
        <polygon points="50,20.5 32,31 32,52 50,41.5" fill="url(#rxCubeRight)" stroke="#FDE68A" strokeOpacity="0.55" strokeWidth="1.2" strokeLinejoin="round" />
        {/* Internal glowing voxel lattice lines */}
        <path d="M23 15.3L41 25.8M41 15.3L23 25.8" stroke="#FFFBEB" strokeOpacity="0.45" strokeWidth="1.1" />
        <polygon points="32,24 38,27.5 38,34.5 32,38 26,34.5 26,27.5" fill="#34D399" stroke="#ECFDF5" strokeWidth="1.1" />
      </svg>
    );
  }

  // quantum_unit
  return (
    <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
      <defs>
        <radialGradient id="rxQuantumGlow" cx="50%" cy="50%" r="52%">
          <stop offset="0%" stopColor="#38BDF8" stopOpacity="0.48" />
          <stop offset="100%" stopColor="#110E0B" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="rxOrbCore" x1="22" y1="20" x2="44" y2="44" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#E0F2FE" />
          <stop offset="45%" stopColor="#38BDF8" />
          <stop offset="100%" stopColor="#6366F1" />
        </linearGradient>
      </defs>
      <circle cx="32" cy="32" r="28" fill="url(#rxQuantumGlow)" />
      {/* Brass & Cyan Orbital Rings */}
      <ellipse cx="32" cy="32" rx="22" ry="9.5" transform="rotate(-28 32 32)" stroke="#38BDF8" strokeWidth="1.7" strokeOpacity="0.85" />
      <ellipse cx="32" cy="32" rx="22" ry="9.5" transform="rotate(28 32 32)" stroke="#E6BE73" strokeWidth="1.6" strokeOpacity="0.8" />
      <ellipse cx="32" cy="32" rx="21" ry="8.5" transform="rotate(90 32 32)" stroke="#818CF8" strokeWidth="1.4" strokeOpacity="0.7" />
      {/* Quantum Singularity Core */}
      <circle cx="32" cy="32" r="9.5" fill="url(#rxOrbCore)" stroke="#F0F9FF" strokeWidth="1.2" />
      <circle cx="29" cy="29" r="2.8" fill="#FFFFFF" opacity="0.85" />
      {/* Orbiting nodes */}
      <circle cx="49" cy="23" r="2.6" fill="#34D399" />
      <circle cx="15" cy="41" r="2.6" fill="#FBBF24" />
    </svg>
  );
};

/**
 * Bespoke crisp SVG icons for Tier 1 raw materials (Silicon Wafer, Lithium Cell, Cryo Coolant).
 */
export const RxRawMaterialArtwork: React.FC<{
  rawId: RawMaterialId;
  className?: string;
}> = ({ rawId, className = 'w-10 h-10' }) => {
  if (rawId === 'silicon') {
    return (
      <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
        <defs>
          <radialGradient id="rawSiGlow" cx="50%" cy="50%" r="52%">
            <stop offset="0%" stopColor="#38BDF8" stopOpacity="0.4" />
            <stop offset="100%" stopColor="#110E0B" stopOpacity="0" />
          </radialGradient>
          <linearGradient id="rawSiDisc" x1="12" y1="12" x2="52" y2="52" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#7DD3FC" />
            <stop offset="45%" stopColor="#1E3A5F" />
            <stop offset="100%" stopColor="#0F172A" />
          </linearGradient>
        </defs>
        <circle cx="32" cy="32" r="28" fill="url(#rawSiGlow)" />
        <circle cx="32" cy="32" r="21" fill="url(#rawSiDisc)" stroke="#E6BE73" strokeWidth="1.8" />
        <g stroke="#BAE6FD" strokeOpacity="0.45" strokeWidth="1">
          <path d="M16 24H48M13 32H51M16 40H48" />
          <path d="M24 16V48M32 13V51M40 16V48" />
        </g>
        <rect x="26" y="26" width="12" height="12" rx="2" fill="#34D399" fillOpacity="0.85" stroke="#ECFDF5" strokeWidth="1.1" />
        <path d="M25 50H39" stroke="#110E0B" strokeWidth="3.5" strokeLinecap="round" />
      </svg>
    );
  }

  if (rawId === 'lithium') {
    return (
      <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
        <defs>
          <radialGradient id="rawLiGlow" cx="50%" cy="50%" r="52%">
            <stop offset="0%" stopColor="#F59E0B" stopOpacity="0.45" />
            <stop offset="100%" stopColor="#110E0B" stopOpacity="0" />
          </radialGradient>
          <linearGradient id="rawLiBody" x1="20" y1="14" x2="44" y2="52" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#FDE68A" />
            <stop offset="50%" stopColor="#D97706" />
            <stop offset="100%" stopColor="#78350F" />
          </linearGradient>
        </defs>
        <circle cx="32" cy="32" r="28" fill="url(#rawLiGlow)" />
        <rect x="25" y="10" width="14" height="5" rx="2" fill="#E6BE73" />
        <rect x="19" y="15" width="26" height="39" rx="6" fill="#1C1712" stroke="#E6BE73" strokeWidth="1.8" />
        <rect x="23" y="20" width="18" height="29" rx="3" fill="url(#rawLiBody)" opacity="0.92" />
        <path d="M34 23L27 35H32.5L30.5 45L38 33H32.5L34 23Z" fill="#FEFCE8" stroke="#451A03" strokeWidth="0.9" strokeLinejoin="round" />
      </svg>
    );
  }

  // coolant
  return (
    <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
      <defs>
        <radialGradient id="rawCoolGlow" cx="50%" cy="50%" r="52%">
          <stop offset="0%" stopColor="#2DD4BF" stopOpacity="0.45" />
          <stop offset="100%" stopColor="#110E0B" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="rawCoolFluid" x1="18" y1="30" x2="46" y2="52" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#67E8F9" />
          <stop offset="100%" stopColor="#0D9488" />
        </linearGradient>
      </defs>
      <circle cx="32" cy="32" r="28" fill="url(#rawCoolGlow)" />
      <rect x="25" y="10" width="14" height="5" rx="2" fill="#E6BE73" />
      <path d="M27 15V25L16 44C14.5 47 16.5 52 20 52H44C47.5 52 49.5 47 48 44L37 25V15H27Z" fill="#131B20" stroke="#99F6E4" strokeOpacity="0.7" strokeWidth="1.7" strokeLinejoin="round" />
      <path d="M21 37H43L46.5 44.5C47.2 46.5 45.8 49.5 43.2 49.5H20.8C18.2 49.5 16.8 46.5 17.5 44.5L21 37Z" fill="url(#rawCoolFluid)" />
      <circle cx="27" cy="43" r="2.2" fill="#ECFEFF" opacity="0.85" />
      <circle cx="36" cy="45.5" r="1.6" fill="#ECFEFF" opacity="0.75" />
      <circle cx="33" cy="33" r="1.8" fill="#5EEAD4" opacity="0.7" />
    </svg>
  );
};

/**
 * Bespoke warm metallic fleet vehicle icons (Electric Van, Heavy E-Truck, Cargo Drone).
 */
export const RxVehicleArtwork: React.FC<{
  vehicleType: FleetVehicleType;
  className?: string;
}> = ({ vehicleType, className = 'w-11 h-11' }) => {
  if (vehicleType === 'e_van') {
    return (
      <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
        <defs>
          <linearGradient id="vanBody" x1="10" y1="20" x2="54" y2="46" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#34302A" />
            <stop offset="100%" stopColor="#16130F" />
          </linearGradient>
        </defs>
        <ellipse cx="32" cy="50" rx="23" ry="4" fill="#000000" fillOpacity="0.45" />
        <path d="M10 38V24C10 21.8 11.8 20 14 20H37.5C39.2 20 40.8 20.8 41.8 22.2L49 31.5H52C53.7 31.5 55 32.8 55 34.5V43C55 44.7 53.7 46 52 46H13C11.3 46 10 44.7 10 43V38Z" fill="url(#vanBody)" stroke="#E6BE73" strokeWidth="1.6" strokeLinejoin="round" />
        <path d="M38 23.5H41.5L47 31H38V23.5Z" fill="#38BDF8" fillOpacity="0.78" />
        <path d="M14 33H34" stroke="#34D399" strokeWidth="2.4" strokeLinecap="round" />
        <rect x="52" y="35" width="3" height="4" rx="1" fill="#FEF08A" />
        <circle cx="21" cy="46" r="5.5" fill="#0C0A08" stroke="#D6A85A" strokeWidth="1.8" />
        <circle cx="21" cy="46" r="2" fill="#E6BE73" />
        <circle cx="44" cy="46" r="5.5" fill="#0C0A08" stroke="#D6A85A" strokeWidth="1.8" />
        <circle cx="44" cy="46" r="2" fill="#E6BE73" />
      </svg>
    );
  }

  if (vehicleType === 'e_truck') {
    return (
      <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
        <defs>
          <linearGradient id="truckCargo" x1="8" y1="16" x2="40" y2="42" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#3B3328" />
            <stop offset="100%" stopColor="#191510" />
          </linearGradient>
        </defs>
        <ellipse cx="32" cy="51" rx="25" ry="4" fill="#000000" fillOpacity="0.45" />
        <rect x="8" y="18" width="31" height="25" rx="3.5" fill="url(#truckCargo)" stroke="#E6BE73" strokeWidth="1.6" />
        <path d="M12 24H35M12 30H35" stroke="#D6A85A" strokeOpacity="0.45" strokeWidth="1.5" strokeLinecap="round" />
        <path d="M12 37H35" stroke="#34D399" strokeWidth="2.2" strokeLinecap="round" />
        <path d="M39 24H48.5C50 24 51.4 24.9 52 26.3L55.5 34V43C55.5 44.4 54.4 45.5 53 45.5H39V24Z" fill="#231E18" stroke="#E6BE73" strokeWidth="1.6" strokeLinejoin="round" />
        <path d="M42 27H48.5L51.5 33.5H42V27Z" fill="#38BDF8" fillOpacity="0.82" />
        <rect x="53" y="36.5" width="3" height="3.8" rx="1" fill="#FEF08A" />
        <circle cx="16.5" cy="46" r="5" fill="#0C0A08" stroke="#D6A85A" strokeWidth="1.7" />
        <circle cx="28.5" cy="46" r="5" fill="#0C0A08" stroke="#D6A85A" strokeWidth="1.7" />
        <circle cx="47.5" cy="46" r="5" fill="#0C0A08" stroke="#D6A85A" strokeWidth="1.7" />
      </svg>
    );
  }

  // drone
  return (
    <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
      <defs>
        <radialGradient id="droneGlow" cx="50%" cy="45%" r="50%">
          <stop offset="0%" stopColor="#34D399" stopOpacity="0.38" />
          <stop offset="100%" stopColor="#110E0B" stopOpacity="0" />
        </radialGradient>
      </defs>
      <circle cx="32" cy="30" r="26" fill="url(#droneGlow)" />
      {/* Rotor discs */}
      <ellipse cx="15" cy="20" rx="9" ry="2.6" fill="#34D399" fillOpacity="0.35" stroke="#6EE7B7" strokeWidth="1.2" />
      <ellipse cx="49" cy="20" rx="9" ry="2.6" fill="#34D399" fillOpacity="0.35" stroke="#6EE7B7" strokeWidth="1.2" />
      {/* Arms */}
      <path d="M15 21L26 28M49 21L38 28" stroke="#E6BE73" strokeWidth="2.4" strokeLinecap="round" />
      {/* Central fuselage */}
      <rect x="22" y="25" width="20" height="10" rx="4" fill="#211C16" stroke="#E6BE73" strokeWidth="1.6" />
      <circle cx="32" cy="30" r="2.6" fill="#38BDF8" />
      {/* Suspended cargo pod */}
      <path d="M27 35V40M37 35V40" stroke="#D6A85A" strokeWidth="1.5" />
      <rect x="23" y="40" width="18" height="12" rx="3" fill="#18140F" stroke="#34D399" strokeWidth="1.5" />
      <path d="M27 46H37" stroke="#F5B951" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
};

/**
 * Rich layered SVG emblems for RAXDEV Shop items (Themes, Skins, Badges, Practical Utility, Boosters).
 */
export const RxShopItemArtwork: React.FC<{
  category: ShopCategory;
  accentColor: string;
  className?: string;
}> = ({ category, accentColor, className = 'w-12 h-12' }) => {
  if (category === 'themes') {
    return (
      <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
        <rect x="8" y="14" width="38" height="28" rx="6" fill="#171410" stroke="#D6A85A" strokeWidth="1.6" />
        <rect x="18" y="22" width="38" height="28" rx="6" fill="#1F1A14" stroke={accentColor} strokeWidth="1.8" />
        <rect x="23" y="28" width="14" height="5" rx="2" fill={accentColor} />
        <rect x="23" y="36" width="26" height="3" rx="1.5" fill="#FAF6EF" fillOpacity="0.45" />
        <rect x="23" y="42" width="18" height="3" rx="1.5" fill="#D6A85A" fillOpacity="0.65" />
        <circle cx="48" cy="30" r="3" fill="#E6BE73" />
      </svg>
    );
  }

  if (category === 'skins') {
    return (
      <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
        {/* Voxel robot head emblem */}
        <path d="M32 10V16" stroke="#E6BE73" strokeWidth="2.2" strokeLinecap="round" />
        <circle cx="32" cy="9" r="3" fill={accentColor} />
        <rect x="15" y="17" width="34" height="30" rx="9" fill="#1B1712" stroke={accentColor} strokeWidth="2" />
        <rect x="20" y="23" width="24" height="13" rx="4" fill="#0B0A08" stroke="#D6A85A" strokeOpacity="0.55" strokeWidth="1.2" />
        <circle cx="27" cy="29.5" r="2.8" fill={accentColor} />
        <circle cx="37" cy="29.5" r="2.8" fill={accentColor} />
        <path d="M26 41H38" stroke="#E6BE73" strokeWidth="2" strokeLinecap="round" />
        <rect x="22" y="49" width="20" height="6" rx="3" fill={accentColor} fillOpacity="0.75" />
      </svg>
    );
  }

  if (category === 'badges') {
    return (
      <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
        <path d="M32 9L50 17V32C50 43.5 42 51.5 32 56C22 51.5 14 43.5 14 32V17L32 9Z" fill="#1D1812" stroke="#E6BE73" strokeWidth="2" strokeLinejoin="round" />
        <path d="M32 14.5L45 20.5V31.5C45 40 39 46.2 32 50C25 46.2 19 40 19 31.5V20.5L32 14.5Z" fill={accentColor} fillOpacity="0.22" stroke={accentColor} strokeWidth="1.3" />
        <path d="M32 21L34.9 27.6L42 28.4L36.6 33.2L38.1 40.2L32 36.6L25.9 40.2L27.4 33.2L22 28.4L29.1 27.6L32 21Z" fill={accentColor} stroke="#FEF3C7" strokeWidth="1" strokeLinejoin="round" />
      </svg>
    );
  }

  if (category === 'boosters') {
    return (
      <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
        <circle cx="32" cy="32" r="22" fill={accentColor} fillOpacity="0.14" stroke="#E6BE73" strokeWidth="1.6" strokeDasharray="4 3" />
        <circle cx="32" cy="32" r="16" fill="#1A1611" stroke={accentColor} strokeWidth="1.8" />
        <path d="M34.5 17L23 34H31.5L29.5 47L41 30H32.5L34.5 17Z" fill={accentColor} stroke="#FEFCE8" strokeWidth="1.2" strokeLinejoin="round" />
      </svg>
    );
  }

  // practical utility / slots
  return (
    <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
      <rect x="13" y="13" width="38" height="11" rx="3.5" fill="#1E1913" stroke="#E6BE73" strokeWidth="1.5" />
      <rect x="13" y="27" width="38" height="11" rx="3.5" fill="#1E1913" stroke={accentColor} strokeWidth="1.7" />
      <rect x="13" y="41" width="38" height="11" rx="3.5" fill="#1E1913" stroke="#D6A85A" strokeOpacity="0.65" strokeWidth="1.5" />
      <circle cx="20" cy="18.5" r="2" fill="#34D399" />
      <circle cx="20" cy="32.5" r="2" fill={accentColor} />
      <circle cx="20" cy="46.5" r="2" fill="#F5B951" />
      <path d="M27 18.5H44M27 32.5H44M27 46.5H44" stroke="#FAF6EF" strokeOpacity="0.45" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
};

