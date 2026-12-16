import { Injectable } from '@nestjs/common';
import { MailerService } from '@nestjs-modules/mailer';

@Injectable()
export class MailService {
  constructor(private readonly mailer: MailerService) {}

  reset(email: string, token: string) {
    return this.mailer.sendMail({
      to: email,
      subject: 'Reinitialisation',
      text: `Token de reinitialisation (15 minutes) : ${token}`,
    });
  }

  loanConfirmation(email: string, title: string, dueDate: Date) {
    return this.mailer.sendMail({
      to: email,
      subject: 'Emprunt confirme',
      text: `Emprunt de « ${title} ». Date limite de retour : ${dueDate.toISOString().slice(0, 10)}.`,
    });
  }

  returnConfirmation(email: string, title: string) {
    return this.mailer.sendMail({
      to: email,
      subject: 'Retour confirme',
      text: `Le retour de « ${title} » est enregistre.`,
    });
  }

  welcome(email: string) {
    return this.mailer.sendMail({
      to: email,
      subject: 'Bienvenue',
      template: 'welcome',
      context: { name: email },
    });
  }
}
