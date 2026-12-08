/** Commercial outbound destination, reused from the verified FIN partner catalog.
 * A referral click is not an order confirmation. No customer information is appended. */
export const STARLINK_AGENT_URL='https://starlink.com/residential?referral=RC-DF-16877467-99110-12&affiliate_agent_id=27';
export function providerHandoffUrl(slug){return slug==='starlink'?STARLINK_AGENT_URL:null;}
export function isDirectHandoff(slug){return providerHandoffUrl(slug)!==null;}
