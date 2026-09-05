import { appEnvironmentConfig } from '@sneat/app';
import { IEnvironmentConfig } from '@sneat/core';

// MyTop7.team uses one runtime-selected environment. appEnvironmentConfig
// returns this production config on every deployed domain and the Firebase
// emulator config only on localhost (decided at runtime from the hostname). No
// environment.prod.ts / fileReplacements: a mis-built or mis-deployed bundle can
// never point real users at the emulator.
//
// Reuses the Sneat platform production Firebase project and its shared
// auth.sneat.co auth domain, Space data, and Firestore configuration.
const environmentConfig = appEnvironmentConfig({
  production: true,
  agents: {},
  firebaseConfig: {
    projectId: 'sneat-eur3-1',
    appId: '1:588648831063:web:303af7e0c5f8a7b10d6b12',
    apiKey: 'AIzaSyCeQu1WC182yD0VHrRm4nHUxVf27fY-MLQ',
    // authDomain is intentionally omitted because appEnvironmentConfig applies
    // the shared auth.sneat.co domain.
    messagingSenderId: '588648831063',
    measurementId: 'G-TYBDTV738R',
  },
  // Full-page redirect sign-in is the robust default for a freshly-deployed
  // domain. BaseAppComponent completes it via getRedirectResult().
  signInMethod: 'redirect',
});

// The shared environment's supported `useNgrok` mode keeps local API calls
// same-origin. The Angular dev-server proxy then owns the per-worktree backend
// port, avoiding the global :4300 listener used by other Sneat products.
export const top7AppEnvironmentConfig: IEnvironmentConfig = {
  ...environmentConfig,
  useNgrok: environmentConfig.firebaseConfig.emulator ? true : undefined,
};
