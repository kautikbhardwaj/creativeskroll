export const enquiryEmail = 'creativeskroll@gmail.com';

/** Build user-controlled delivery links for the same locally prepared brief. */
export function buildEnquiryLinks(message: string, whatsappUrl: string): { email: string; whatsapp: string } {
  const subject = encodeURIComponent('Creative Skroll project enquiry');
  const body = encodeURIComponent(message);
  return {
    email: `mailto:${enquiryEmail}?subject=${subject}&body=${body}`,
    whatsapp: `${whatsappUrl.split('?')[0]}?text=${body}`,
  };
}
