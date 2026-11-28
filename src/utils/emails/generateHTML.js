export const template = (code, firstName) => `
<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
</head>

<body style="font-family: Arial, sans-serif; margin: 0; padding: 20px 0; background-color: #151414;">
  <div style="max-width: 600px; margin: 0 auto; background-color: #ffffff; border: 1px solid #dddddd; border-radius: 8px; overflow: hidden;">

    <div style="background-color: #007BFF; color: #ffffff; text-align: center; padding: 20px;">
      <h1 style="margin: 0; font-size: 24px;">Activate Your Account</h1>
    </div>

    <div style="padding: 20px; color: #333333; line-height: 1.6;">
      <h2 style="margin-top: 0; color: #007BFF;">Hello ${firstName || "there"},</h2>

      <p style="margin: 0 0 12px 0;">
        Thank you for signing up with Saraha App.
        To complete your registration, use this verification code:
      </p>

      <div style="display: inline-block; background-color: #007BFF; color: #ffffff; padding: 12px 24px; border-radius: 6px; font-size: 20px; font-weight: bold; letter-spacing: 3px; font-family: monospace; margin: 16px 0;">
        ${code}
      </div>

      <p style="margin: 12px 0;">
        This code expires in 5 minutes. If you did not sign up for this account, please ignore this email.
      </p>

      <p style="margin: 16px 0 0 0;">Best regards,<br>Saraha Application Team</p>
    </div>

    <div style="background-color: #f4f4f4; color: #777777; text-align: center; padding: 15px; font-size: 12px;">
      <p style="margin: 0;">All rights reserved.</p>
    </div>

  </div>
</body>
</html>
`;