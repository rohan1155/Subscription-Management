/**
 * Template-Based Notification System (Section 4.6).
 *
 * Uses a template-based approach so that message copy can be
 * updated without modifying code. Templates use {{variable}}
 * placeholders that are interpolated at render time.
 */

const templates = {
  renewal: 'Your "{{planName}}" subscription expires in {{daysRemaining}} day(s). Please renew to continue your service.',
  expiry: 'Your "{{planName}}" subscription has expired. Renew now to regain access to your services.',
  welcome: 'Welcome to the Subscription Management System! Browse our plans to get started.',
  payment_success: 'Payment of ${{amount}} for your "{{planName}}" subscription was processed successfully.',
  payment_failed: 'Payment of ${{amount}} for your "{{planName}}" subscription failed. We will retry automatically.',
  plan_changed: 'Your subscription has been changed from "{{oldPlan}}" to "{{newPlan}}" successfully.',
  cancellation: 'Your "{{planName}}" subscription has been cancelled. You can resubscribe anytime.',
};

/**
 * Render a notification template with the provided data.
 * @param {string} type - Template key (e.g. 'renewal', 'expiry')
 * @param {object} data - Key-value pairs for placeholder interpolation
 * @returns {string} Rendered message string
 */
function renderTemplate(type, data = {}) {
  let template = templates[type];
  if (!template) {
    return `Notification: ${type}`;
  }
  for (const [key, value] of Object.entries(data)) {
    template = template.replace(new RegExp(`\\{\\{${key}\\}\\}`, 'g'), String(value));
  }
  return template;
}

module.exports = { templates, renderTemplate };
