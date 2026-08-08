import nodemailer from "nodemailer";
import config from "../config/db";

/** Lazily-created, module-level transporter (one connection pool for the process). */
let transporter: nodemailer.Transporter | null = null;

function getTransporter(): nodemailer.Transporter {
  if (!transporter) {
    transporter = nodemailer.createTransport({
      host: config.email.host,
      port: config.email.port,
      secure: config.email.secure, // true for 465, false for 587/25
      auth: {
        user: config.email.user,
        pass: config.email.pass,
      },
    });
  }
  return transporter;
}

export interface SendInviteEmailOptions {
  to: string;
  inviteLink: string;
  role: string;
}

/**
 * Sends an invitation email to the given address.
 * The invite link is valid for 24 hours.
 */
export async function sendInviteEmail({
  to,
  inviteLink,
  role,
}: SendInviteEmailOptions): Promise<void> {
  const transport = getTransporter();

  const html = `
    <!DOCTYPE html>
    <html lang="en">
    <head>
      <meta charset="UTF-8" />
      <meta name="viewport" content="width=device-width, initial-scale=1.0" />
      <title>You've been invited</title>
      <style>
        body { margin: 0; padding: 0; background: #f4f6f9; font-family: 'Segoe UI', Arial, sans-serif; }
        .wrapper { max-width: 560px; margin: 40px auto; background: #ffffff; border-radius: 12px;
                   box-shadow: 0 4px 24px rgba(0,0,0,0.08); overflow: hidden; }
        .header { background: linear-gradient(135deg, #6366f1 0%, #4f46e5 100%);
                  padding: 36px 40px; text-align: center; }
        .header h1 { margin: 0; color: #ffffff; font-size: 24px; font-weight: 700;
                     letter-spacing: -0.5px; }
        .header p  { margin: 8px 0 0; color: rgba(255,255,255,0.80); font-size: 14px; }
        .body { padding: 36px 40px; }
        .body p { margin: 0 0 16px; color: #374151; font-size: 15px; line-height: 1.6; }
        .badge { display: inline-block; background: #ede9fe; color: #5b21b6;
                 font-size: 12px; font-weight: 600; text-transform: uppercase;
                 letter-spacing: 0.5px; padding: 4px 10px; border-radius: 20px; margin-bottom: 24px; }
        .btn-wrap { text-align: center; margin: 28px 0; }
        .btn { display: inline-block; background: linear-gradient(135deg, #6366f1 0%, #4f46e5 100%);
               color: #ffffff !important; text-decoration: none; font-size: 15px; font-weight: 600;
               padding: 14px 32px; border-radius: 8px; }
        .link-fallback { font-size: 12px; color: #9ca3af; word-break: break-all; }
        .footer { background: #f9fafb; padding: 20px 40px; text-align: center;
                  font-size: 12px; color: #9ca3af; }
      </style>
    </head>
    <body>
      <div class="wrapper">
        <div class="header">
          <h1>Report Management System</h1>
          <p>You have a new invitation</p>
        </div>
        <div class="body">
          <span class="badge">Role: ${role}</span>
          <p>Hi there,</p>
          <p>You've been invited to join <strong>Report Management System</strong> as a <strong>${role}</strong>. Click the button below to accept your invitation and set up your account.</p>
          <p>This link will expire in <strong>24 hours</strong>.</p>
          <div class="btn-wrap">
            <a href="${inviteLink}" class="btn">Accept Invitation</a>
          </div>
          <p class="link-fallback">If the button doesn't work, copy and paste this link into your browser:<br />${inviteLink}</p>
        </div>
        <div class="footer">
          If you weren't expecting this invitation, you can safely ignore this email.
        </div>
      </div>
    </body>
    </html>
  `;

  await transport.sendMail({
    from: `"Report Management System" <${config.email.from}>`,
    to,
    subject: "You've been invited to Report Management System",
    html,
  });
}
