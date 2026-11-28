import { EventEmitter } from "node:events";

import { emailSubject, sendEmail } from "../emails/email.utils.js";

import { template } from "../emails/generateHTML.js";

export const eventEmitter = new EventEmitter();

eventEmitter.on("confirmEmail", async (data) => {
  await sendEmail({
    to: data.to,
    subject: emailSubject.confirmEmail,
    html: template(data.otp, data.firstName),
  }).catch((err) => {
    console.log(
      `Error in sending confirmation Email: ${err}`
    );
  });
});

eventEmitter.on("resetPassword", async (data) => {
  await sendEmail({
    to: data.to,
    subject: emailSubject.resetPassword,
    html: template(data.otp, data.firstName),
  }).catch((err) => {
    console.log(
      `Error in sending confirmation Email: ${err}`
    );
  });
});

