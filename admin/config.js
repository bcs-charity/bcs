/* BCS CMS configuration.
   googleClientId: OAuth 2.0 Web client ID from Google Cloud Console
     (authorised JavaScript origins: https://frekland.github.io,
     https://new.bereavementcareandsupport.co.uk; add
     https://bcs-charity.github.io for the organisation Pages address).
     Custom-domain cutover: add https://bereavementcareandsupport.co.uk
     (and www) to that OAuth client's authorised origins, and redeploy
     cms-worker/worker.js (it already tolerates both origins).
   brokerUrl: URL of the deployed cms-worker (verifies Google sign-in and
     holds the GitHub token server-side). Until both are set, the admin runs
     in local preview mode and publishing needs a personal GitHub token. */
window.BCS_CMS_CONFIG = {
  googleClientId: '117004760545-hpcplqb02eguic24j1v86sohhlvag5j5.apps.googleusercontent.com',
  brokerUrl: 'https://bcs-cms.jlscott-uk.workers.dev',
  allowlist: ['davescott121@gmail.com', 'jlscott.uk@gmail.com'],
  repo: 'bcs-charity/bcs',
  branch: 'main',
  contentPath: 'content/site.json'
};
