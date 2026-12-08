import {SITE_ORIGIN} from './site-identity.mjs';
export const PRIVATE_OUTPUT='.him-private-publication-output';
export function publicationMode(env=process.env){
 if(env.I4A_RELEASE_AUTHORIZED==='true'||env.HIM_ORDER_SUBMISSION_ENABLED==='true')throw Error('Order runtime and other site release flags cannot enable a build');
 const rehearsal=env.HIM_PRIVATE_PUBLICATION_REHEARSAL==='true';
 if(env.HIM_RELEASE_AUTHORIZED==='true'){
  if(rehearsal||env.NETLIFY!=='true'||env.CONTEXT!=='production'||env.URL!==SITE_ORIGIN||!env.HIM_APPROVED_SITE_ID||env.SITE_ID!==env.HIM_APPROVED_SITE_ID)throw Error('Production requires the authorized Home Internet Match Netlify project and domain');
  return 'production';
 }
 return rehearsal?'private-rehearsal':'preview';
}
export function publicationRobots(indexable,env=process.env){return publicationMode(env)==='preview'?'noindex, nofollow':indexable?'index, follow':'noindex, follow';}
export function requirePreview(env=process.env){if(publicationMode(env)!=='preview')throw Error('Default preview cannot run a production/rehearsal build');}
export function requireBuild(env=process.env){if(publicationMode(env)==='private-rehearsal')throw Error('Private rehearsal must use isolated output');}
