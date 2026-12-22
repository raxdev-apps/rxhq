/* Samostojna RAXDEV denarnica (rx-wallet.js): isti raxdevBridge kot v RXDEV1, brez 3D robota.
   Če se robot naloži pozneje, uporabi isto denarnico (window.RAXDEV_BRIDGE), zato je stanje vedno eno. */
import { getRaxdevBridge } from '../services/raxdevBridge';
import { watchWelcomeGem } from '../services/welcomeGem';

if (typeof window !== 'undefined') {
  void getRaxdevBridge().initAuth();
  watchWelcomeGem();
}
