/**
 * JobVision CV Sync Pro — Navigation Controller
 * Manages mode switching (Wizard vs Steady State) and tab activation
 */

import { STORAGE_KEYS } from '../constants/action-types.js';
import { storageService } from '../services/storage.service.js';

export class NavigationController {
  constructor(appContext) {
    this.ctx = appContext;
    this.setupListeners();
  }

  setupListeners() {
    const tabs = document.querySelectorAll('.nav-tab');
    tabs.forEach(tab => {
      tab.addEventListener('click', async () => {
        const target = tab.getAttribute('data-tab');
        if (target) {
          this.activateTab(target);
          await storageService.set({ [STORAGE_KEYS.ACTIVE_TAB_ID]: target });
        }
      });
    });
  }

  /**
   * Activates a specific tab panel
   * @param {string} tabId 
   */
  activateTab(tabId) {
    this.ctx.state.activeTab = tabId;
    const tabs = document.querySelectorAll('.nav-tab');
    const panels = document.querySelectorAll('.tab-panel');

    tabs.forEach(t => t.classList.toggle('active', t.getAttribute('data-tab') === tabId));
    panels.forEach(p => p.classList.toggle('active', p.id === tabId));

    if (tabId === 'tab-diff') {
      this.ctx.diffController.renderDiffTable();
    } else if (tabId === 'tab-ledger') {
      this.ctx.ledgerController.renderLedger();
    }
  }

  /**
   * Switches view mode between Wizard (Mode A) and Steady-State Dashboard (Mode B)
   */
  updateNavMode() {
    const wizardStrip = document.getElementById('wizard-step-strip');
    const navBar = document.getElementById('app-nav-bar');

    if (!this.ctx.state.onboardingCompleted) {
      if (wizardStrip) wizardStrip.classList.remove('hidden');
      if (navBar) navBar.classList.add('hidden');
      this.activateTab('tab-wizard');
    } else {
      if (wizardStrip) wizardStrip.classList.add('hidden');
      if (navBar) navBar.classList.remove('hidden');
      this.activateTab(this.ctx.state.activeTab || 'tab-ledger');
    }
  }
}
