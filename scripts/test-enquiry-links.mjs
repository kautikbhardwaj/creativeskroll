import test from 'node:test';
import assert from 'node:assert/strict';
import { buildEnquiryLinks, enquiryEmail } from '../src/lib/enquiry-links.ts';

test('email and WhatsApp links carry the same reviewed project brief', () => {
  const message = 'Hi Sanchita, I would like to discuss a design project.\nBudget: ₹10,000–₹25,000\nBrief: Café menu & identity';
  const links = buildEnquiryLinks(message, 'https://wa.me/917891447123?text=existing');
  const email = new URL(links.email);
  const whatsapp = new URL(links.whatsapp);
  assert.equal(email.protocol, 'mailto:');
  assert.equal(email.pathname, enquiryEmail);
  assert.equal(email.searchParams.get('subject'), 'Creative Skroll project enquiry');
  assert.equal(email.searchParams.get('body'), message);
  assert.equal(whatsapp.hostname, 'wa.me');
  assert.equal(whatsapp.pathname, '/917891447123');
  assert.equal(whatsapp.searchParams.get('text'), message);
});
