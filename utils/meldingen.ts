// utils/meldingen.ts
// Meldingen die de marketingsite na het verzenden van een formulier toont, per taal.
// Letterlijk overgenomen uit de site (teksten in de pagina en in de formulier-code).
import { type Taal } from './paden';

/** Registratieformulier: bevestiging na gelukt versturen en foutmeldingen per soort fout. */
export const REGISTRATIE_MELDINGEN: Record<Taal, {
  verzondenTitel: string; verzonden: string; invalid: string; limited: string; failed: string;
}> = {
  it: {
    verzondenTitel: 'Controlla la tua e-mail',
    verzonden: "Ti abbiamo inviato un'e-mail con un codice per confermare la registrazione. Non la trovi? Guarda anche nella cartella spam.",
    invalid: 'Controlla i campi evidenziati.',
    limited: 'Hai già inviato più registrazioni. Controlla la tua e-mail o riprova più tardi.',
    failed: 'Non è stato possibile inviare la registrazione. Riprova o scrivici a moduli@nuoviva.it.',
  },
  en: {
    verzondenTitel: 'Check your e-mail',
    verzonden: "We sent you an e-mail with a code to confirm your registration. Can't find it? Look in your spam folder too.",
    invalid: 'Please check the highlighted fields.',
    limited: 'You already sent several registrations. Check your e-mail or try again later.',
    failed: 'Your registration could not be sent. Please try again or write to moduli@nuoviva.it.',
  },
  de: {
    verzondenTitel: 'Prüfen Sie Ihre E-Mails',
    verzonden: 'Wir haben Ihnen eine E-Mail mit einem Code zur Bestätigung Ihrer Anmeldung gesendet. Nicht gefunden? Schauen Sie auch im Spam-Ordner nach.',
    invalid: 'Bitte prüfen Sie die markierten Felder.',
    limited: 'Sie haben bereits mehrere Anmeldungen gesendet. Prüfen Sie Ihre E-Mails oder versuchen Sie es später erneut.',
    failed: 'Die Anmeldung konnte nicht gesendet werden. Bitte versuchen Sie es erneut oder schreiben Sie an moduli@nuoviva.it.',
  },
};

/** Contactformulier "Or leave us a message" op de homepage. */
export const CONTACT_MELDINGEN: Record<Taal, { verzonden: string; fout: string; bezig: string }> = {
  it: {
    verzonden: 'Grazie! Abbiamo ricevuto il tuo messaggio e ti risponderemo presto.',
    fout: 'Non è stato possibile inviare il messaggio. Riprova o scrivici via e-mail.',
    bezig: 'Invio in corso…',
  },
  en: {
    verzonden: 'Thank you! We received your message and will reply soon.',
    fout: 'Your message could not be sent. Please try again or e-mail us.',
    bezig: 'Sending…',
  },
  de: {
    verzonden: 'Danke! Wir haben Ihre Nachricht erhalten und melden uns bald.',
    fout: 'Die Nachricht konnte nicht gesendet werden. Bitte versuchen Sie es erneut oder schreiben Sie uns eine E-Mail.',
    bezig: 'Wird gesendet…',
  },
};
