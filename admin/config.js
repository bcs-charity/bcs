/* BCS CMS configuration.
   googleClientId: OAuth 2.0 Web client ID from Google Cloud Console
     (authorised JavaScript origin: https://frekland.github.io).
   brokerUrl: URL of the deployed cms-worker (verifies Google sign-in and
     holds the GitHub token server-side). Until both are set, the admin runs
     in local preview mode and publishing needs a personal GitHub token. */
window.BCS_CMS_CONFIG = {
  googleClientId: '',
  brokerUrl: '',
  allowlist: ['davescott121@gmail.com', 'jlscott.uk@gmail.com'],
  repo: 'frekland/bcs',
  branch: 'main',
  contentPath: 'content/site.json'
};
