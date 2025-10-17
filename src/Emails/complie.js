import fs from 'fs'
import path from "path";
import mjml2html from 'mjml'

const ALLOWED_KEYS = ["username", "resetLink", "otpCode"];

export function ComplieEmail(TemplateName, variables) {

    const FileName = path.join(
        process.cwd(),
        "auth-service",
        "src",
        "Emails",
        "Templates",
        `${TemplateName}.mjml`
    )

    if (!fs.existsSync(templatePath)) {
        throw new Error(`Template "${templateName}" not found at ${templatePath}`);
    }

    let mjmlContent = fs.readFileSync(FileName, "utf-8")

    Object.keys(variables).forEach((key) => {
        if (!ALLOWED_KEYS.includes(key)) {
            throw new Error('non supported key')
        }
        const regex = new RegExp(`{{${key}}}`, "g");
        mjmlContent = mjmlContent.replace(regex, variables[key])
    })

    let { html, error } = mjml2html(mjmlContent)

    if (errors && errors.length > 0) {
        console.error("MJML Compilation Errors:", errors);
    }

    return html

}