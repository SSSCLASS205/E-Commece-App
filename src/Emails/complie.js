import fs from 'fs';
import path from 'path';
import mjml2html from 'mjml';

const ALLOWED_KEYS = ['username', 'resetLink', 'otpCode'];

export function compileEmail(templateName, variables) {
  const templatePath = path.join(
    process.cwd(),
    'src',
    'Emails',
    'Templates',
    `${templateName}.mjml`
  );

  if (!fs.existsSync(templatePath)) {
    throw new Error(`Template "${templateName}" not found at ${templatePath}`);
  }

  let mjmlContent = fs.readFileSync(templatePath, 'utf-8');

  Object.keys(variables).forEach((key) => {
    if (!ALLOWED_KEYS.includes(key)) {
      throw new Error(`Non-supported key: ${key}`);
    }
    const regex = new RegExp(`{{${key}}}`, 'g');
    mjmlContent = mjmlContent.replace(regex, variables[key]);
  });

  const result = mjml2html(mjmlContent);

  if (result.errors && result.errors.length > 0) {
    console.error('MJML Compilation Errors:', result.errors);
  }

  return result.html;
}
