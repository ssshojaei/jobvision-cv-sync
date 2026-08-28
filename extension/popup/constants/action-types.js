/**
 * JobVision CV Sync Pro — Action Types and Constants
 */

export const API_CONFIG = {
  JOBVISION_BASE_URL: 'https://candidateapi.jobvision.ir/api/v1',
  GEMINI_BASE_URL: 'https://generativelanguage.googleapis.com',
  DEFAULT_GEMINI_MODEL: 'gemini-1.5-flash',
  DEFAULT_API_VERSION: 'v1beta'
};

export const STORAGE_KEYS = {
  JV_TOKEN: 'jv_token',
  GEMINI_API_KEY: 'gemini_api_key',
  GEMINI_MODEL: 'gemini_model',
  GEMINI_API_VERSION: 'gemini_api_version',
  LAST_PARSED_CV: 'last_parsed_cv',
  LAST_FILE_NAME: 'last_file_name',
  LAST_SYNC_TIME: 'last_sync_time',
  ONBOARDING_COMPLETED: 'onboarding_completed',
  ACTIVE_TAB_ID: 'active_tab_id',
  WIZARD_STEP: 'wizard_step',
  APP_LANG: 'app_lang'
};

export const MESSAGE_ACTIONS = {
  GET_AUTH_TOKEN: 'GET_AUTH_TOKEN',
  SHOW_TOAST: 'SHOW_TOAST',
  RELOAD_CV_PAGE: 'RELOAD_CV_PAGE',
  SET_BADGE: 'SET_BADGE',
  GET_ACTIVE_JV_TAB: 'GET_ACTIVE_JV_TAB'
};

export const STATUS_STATES = {
  IDLE: 'idle',
  CONNECTED: 'connected',
  PARSING: 'parsing',
  SYNCING: 'syncing',
  SUCCESS: 'success',
  ERROR: 'error'
};
