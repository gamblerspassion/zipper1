// Read-only launch preflight. Never creates a site, deploys, submits a lead or enables flags.
import {SITE_ORIGIN} from './site-identity.mjs';
const isSiteId=s=>/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(String(s||''));
const isCommit=s=>/^[a-f0-9]{40}$/i.test(String(s||''));
const validEmail=s=>/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(s||''));
export function assessIndependentRelease({env={},evidence={},approvedSiteId='',privacyContact=''}={}){
 const checks=[];
 const add=(id,ok)=>checks.push({id,ok:!!ok});
 add('independent-site',isSiteId(approvedSiteId)&&env.SITE_ID===approvedSiteId);
 add('production-context',env.NETLIFY==='true'&&env.CONTEXT==='production');
 add('canonical-origin',env.URL===SITE_ORIGIN);
 add('other-site-release-disabled',env.I4A_RELEASE_AUTHORIZED!=='true');
 add('candidate-identity',isCommit(env.COMMIT_REF)&&env.COMMIT_REF===evidence.acceptedCommit);
 add('integrated-acceptance',evidence.integratedAcceptance===true);
 add('production-publication-path',evidence.publicationPathValidated===true);
 add('owner-release-authorization',evidence.ownerReleaseAuthorized===true);
 add('privacy-contact',validEmail(privacyContact)&&evidence.privacyContactVerified===true);
 add('restricted-receiver',evidence.receiverConfigured===true&&evidence.receiverAccessReviewed===true);
 add('identity-and-retention',evidence.identityRequirementsApproved===true&&evidence.retentionApproved===true);
 add('privacy-and-consent',evidence.privacyConsentApproved===true);
 add('synthetic-receipt',evidence.syntheticDownstreamReceiptVerified===true);
 add('sender-recipient',evidence.senderRecipientApproved===true);
 add('production-configuration',evidence.productionConfigVerified===true);
 return {ready:checks.every(c=>c.ok),checks,blocked:checks.filter(c=>!c.ok).map(c=>c.id)};
}
