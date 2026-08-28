/**
 * JobVision CV Sync Pro — JobVision Candidate API Service
 * Comprehensive REST client for Candidate API on candidateapi.jobvision.ir
 */

import { API_CONFIG, MESSAGE_ACTIONS } from '../constants/action-types.js';
import { cleanToken } from '../utils/token.util.js';

export class JobVisionApiService {
  constructor() {
    this.baseUrl = API_CONFIG.JOBVISION_BASE_URL;
    this.token = '';
  }

  /**
   * Updates authorization token
   * @param {string} token 
   */
  setToken(token) {
    this.token = cleanToken(token);
  }

  /**
   * Gets current token
   * @returns {string}
   */
  getToken() {
    return this.token;
  }

  /**
   * Generic API caller with error handling and json validation
   * @param {string} endpoint 
   * @param {'GET'|'POST'|'PUT'|'DELETE'} method 
   * @param {object} [body] 
   * @returns {Promise<any>}
   */
  async request(endpoint, method = 'GET', body = null) {
    const token = this.token;
    if (!token) {
      throw new Error('No authentication token provided.');
    }

    const options = {
      method,
      headers: {
        'Accept': 'application/json, text/plain, */*',
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      }
    };

    if (body && (method === 'POST' || method === 'PUT')) {
      options.body = JSON.stringify(body);
    }

    const response = await fetch(`${this.baseUrl}${endpoint}`, options);
    if (!response.ok) {
      throw new Error(`HTTP Error ${response.status}: ${response.statusText}`);
    }

    const result = await response.json();
    if (result && result.isSuccess === false) {
      throw new Error(result.message || 'JobVision API operation failed.');
    }

    return result;
  }

  /**
   * Fetches full Candidate CV structure from JobVision
   * @returns {Promise<object|null>}
   */
  async getMyCv() {
    try {
      const res = await this.request('/MyCv/GetMyCv', 'GET');
      if (res && res.isSuccess && res.data) {
        return res.data;
      }
      return null;
    } catch (err) {
      console.warn('[JobVisionApiService] Failed to fetch CV:', err.message);
      return null;
    }
  }

  /**
   * Updates About Me section (Persian and/or English)
   * @param {string} aboutMeFa 
   * @param {string} aboutMeEn 
   * @returns {Promise<any>}
   */
  async updateAboutMe(aboutMeFa, aboutMeEn) {
    return await this.request('/MyCv/UpdateAboutMe', 'POST', {
      aboutMeFa,
      aboutMeEn
    });
  }

  /**
   * Adds a skill to candidate profile
   * @param {string} title 
   * @param {number} [levelId=125] 
   * @returns {Promise<any>}
   */
  async addSkill(title, levelId = 125) {
    return await this.request('/MyCv/AddOtherSkill', 'POST', {
      titleFa: title,
      titleEn: title,
      skillLevelId: levelId
    });
  }

  /**
   * Saves or creates a work experience record
   * @param {object} payload 
   * @returns {Promise<any>}
   */
  async saveWorkExperience(payload) {
    return await this.request('/MyCv/SaveWorkExperience', 'POST', payload);
  }

  /**
   * Saves or creates an education record
   * @param {object} payload 
   * @returns {Promise<any>}
   */
  async saveEducation(payload) {
    return await this.request('/MyCv/SaveEducation', 'POST', payload);
  }

  /**
   * Attempts to auto-detect JWT token from any open JobVision browser tabs
   * @returns {Promise<string|null>}
   */
  async autoDetectTokenFromTabs() {
    if (typeof chrome === 'undefined' || !chrome.tabs || !chrome.tabs.query) {
      return null;
    }

    try {
      const tabs = await chrome.tabs.query({ url: ['*://jobvision.ir/*', '*://*.jobvision.ir/*'] });
      for (const tab of tabs) {
        try {
          const response = await chrome.tabs.sendMessage(tab.id, { action: MESSAGE_ACTIONS.GET_AUTH_TOKEN });
          if (response && response.token) {
            const cleaned = cleanToken(response.token);
            if (cleaned) {
              this.setToken(cleaned);
              return cleaned;
            }
          }
        } catch (e) {
          // Tab may not have content script ready or user on login page
        }
      }
    } catch (e) {
      console.warn('[JobVisionApiService] Error auto-detecting token:', e);
    }
    return null;
  }

  /**
   * Broadcasts reload command or refreshes open JobVision tabs
   */
  async reloadCandidateTabs() {
    if (typeof chrome === 'undefined' || !chrome.tabs || !chrome.tabs.query) return;
    try {
      const tabs = await chrome.tabs.query({ url: ['*://jobvision.ir/*', '*://*.jobvision.ir/*'] });
      for (const tab of tabs) {
        try {
          await chrome.tabs.sendMessage(tab.id, { action: MESSAGE_ACTIONS.RELOAD_CV_PAGE });
        } catch (e) {
          // Fallback to chrome.tabs.reload if content script didn't intercept
          chrome.tabs.reload(tab.id);
        }
      }
    } catch (e) {
      console.warn('[JobVisionApiService] Error reloading tabs:', e);
    }
  }

  /**
   * Injects a toast notification into open JobVision tabs
   * @param {string} message 
   * @param {'info'|'success'|'error'} toastType 
   */
  async sendToastToActiveTabs(message, toastType = 'info') {
    if (typeof chrome === 'undefined' || !chrome.tabs || !chrome.tabs.query) return;
    try {
      const tabs = await chrome.tabs.query({ url: ['*://jobvision.ir/*', '*://*.jobvision.ir/*'] });
      for (const tab of tabs) {
        try {
          await chrome.tabs.sendMessage(tab.id, {
            action: MESSAGE_ACTIONS.SHOW_TOAST,
            message,
            toastType
          });
        } catch (e) {}
      }
    } catch (e) {}
  }
}

export const jobVisionApiService = new JobVisionApiService();
