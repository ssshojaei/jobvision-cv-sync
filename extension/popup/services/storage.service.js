/**
 * JobVision CV Sync Pro — Storage Service
 * Enterprise-level wrapper for chrome.storage.local with defaults and fallback
 */

import { STORAGE_KEYS } from '../constants/action-types.js';

class StorageService {
  /**
   * Retrieves data from chrome.storage.local with fallback
   * @param {string|string[]} keys 
   * @returns {Promise<any>}
   */
  async get(keys) {
    try {
      if (typeof chrome !== 'undefined' && chrome.storage && chrome.storage.local) {
        return await chrome.storage.local.get(keys);
      }
      // Fallback for standalone/mock testing environments
      const result = {};
      const keyList = Array.isArray(keys) ? keys : [keys];
      keyList.forEach(k => {
        const item = localStorage.getItem(k);
        if (item !== null) {
          try {
            result[k] = JSON.parse(item);
          } catch (e) {
            result[k] = item;
          }
        }
      });
      return result;
    } catch (err) {
      console.error('[StorageService] Error getting keys:', keys, err);
      return {};
    }
  }

  /**
   * Saves data into chrome.storage.local
   * @param {object} items 
   * @returns {Promise<void>}
   */
  async set(items) {
    try {
      if (typeof chrome !== 'undefined' && chrome.storage && chrome.storage.local) {
        await chrome.storage.local.set(items);
        return;
      }
      // Fallback for standalone/mock testing environments
      Object.keys(items).forEach(k => {
        const val = typeof items[k] === 'object' ? JSON.stringify(items[k]) : String(items[k]);
        localStorage.setItem(k, val);
      });
    } catch (err) {
      console.error('[StorageService] Error setting items:', items, err);
    }
  }

  /**
   * Removes specific keys from storage
   * @param {string|string[]} keys 
   * @returns {Promise<void>}
   */
  async remove(keys) {
    try {
      if (typeof chrome !== 'undefined' && chrome.storage && chrome.storage.local) {
        await chrome.storage.local.remove(keys);
        return;
      }
      const keyList = Array.isArray(keys) ? keys : [keys];
      keyList.forEach(k => localStorage.removeItem(k));
    } catch (err) {
      console.error('[StorageService] Error removing keys:', keys, err);
    }
  }

  /**
   * Clear all stored extension state
   * @returns {Promise<void>}
   */
  async clear() {
    try {
      if (typeof chrome !== 'undefined' && chrome.storage && chrome.storage.local) {
        await chrome.storage.local.clear();
      } else {
        localStorage.clear();
      }
    } catch (err) {
      console.error('[StorageService] Error clearing storage:', err);
    }
  }
}

export const storageService = new StorageService();
