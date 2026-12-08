/** Private publication rehearsal is isolated from the default deployable preview. No live release authorization. */
export const PRIVATE_OUTPUT='.him-private-publication-output';
export function publicationMode(env=process.env){
 for(const key of ['I4A_RELEASE_AUTHORIZED','HIM_RELEASE_AUTHORIZED','HIM_ORDER_SUBMISSION_ENABLED'])if(env[key]==='true')throw Error('Live publication and order submission remain disabled: '+key);
 return env.HIM_PRIVATE_PUBLICATION_REHEARSAL==='true'?'private-rehearsal':'preview';
}
export function publicationRobots(indexable,env=process.env){
 return publicationMode(env)==='private-rehearsal'?(indexable?'index, follow':'noindex, follow'):'noindex, nofollow';
}
export function requirePreview(env=process.env){if(publicationMode(env)!=='preview')throw Error('Default build cannot run the private publication rehearsal');}
