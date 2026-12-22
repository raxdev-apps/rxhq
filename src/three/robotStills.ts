import type { AgentId } from '../types/bothq';
import closer from '../assets/fallback/robot-closer.webp';
import creator from '../assets/fallback/robot-creator.webp';
import manager from '../assets/fallback/robot-manager.webp';
import oracle from '../assets/fallback/robot-oracle.webp';
import scout from '../assets/fallback/robot-scout.webp';
import sparky from '../assets/fallback/robot-sparky.webp';

/** Vnaprej zajeti portreti: vidni takoj in tudi brez 3D. */
export const ROBOT_STILLS: Record<AgentId, string> = { scout, oracle, manager, closer, sparky, creator };
