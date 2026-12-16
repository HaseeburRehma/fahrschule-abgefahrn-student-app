/**
 * Lightweight i18n — German default, English translation. No dependency.
 *
 * A single flat DICTIONARY keyed by dot-path. Convention: add a key here when
 * a string is shared in 3+ places; otherwise components inline strings via the
 * local `L(de, en)` helper (see useL below). The chosen locale persists in
 * AsyncStorage under `abgefahrn.locale`; German is the default.
 */

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react'
import AsyncStorage from '@react-native-async-storage/async-storage'

import type { Locale } from '@/lib/types'
import { V2 } from './v2'

const STORAGE_KEY = 'abgefahrn.locale'

type Dict = Record<string, string>

const DE: Dict = {
  // App chrome
  'app.name': 'Fahrschule Abgefahrn',
  'common.loading': 'Wird geladen…',
  'common.retry': 'Erneut versuchen',
  'common.save': 'Speichern',
  'common.cancel': 'Abbrechen',
  'common.close': 'Schließen',
  'common.back': 'Zurück',
  'common.next': 'Weiter',
  'common.send': 'Senden',
  'common.search': 'Suchen',
  'common.none': 'Keine',
  'common.empty': 'Nichts vorhanden',
  'common.error': 'Etwas ist schiefgelaufen.',
  'common.required': 'Pflichtfeld',
  'common.optional': 'Optional',
  'common.saved': 'Gespeichert.',

  // Tabs
  'tabs.home': 'Start',
  'tabs.notifications': 'Mitteilungen',
  'tabs.theory': 'Theorie',
  'tabs.schedule': 'Termine',
  'tabs.settings': 'Einstellungen',

  // Auth (passwordless OTP)
  'auth.title': 'Anmelden',
  'auth.subtitle': 'Melde dich mit deiner E-Mail-Adresse an.',
  'auth.email': 'E-Mail-Adresse',
  'auth.emailPlaceholder': 'name@beispiel.de',
  'auth.sendCode': 'Code senden',
  'auth.codeSentTitle': 'Code eingeben',
  'auth.codeSentSubtitle': 'Wir haben dir einen 6-stelligen Code an {email} geschickt.',
  'auth.code': '6-stelliger Code',
  'auth.verify': 'Anmelden',
  'auth.resend': 'Code erneut senden',
  'auth.changeEmail': 'E-Mail ändern',
  'auth.checkSpam': 'Keine E-Mail erhalten? Sieh auch im Spam-Ordner nach.',
  'auth.err.notRegistered':
    'Diese E-Mail ist nicht registriert. Bitte wende dich an deine Fahrschule.',
  'auth.err.invalidCode': 'Der Code ist ungültig oder abgelaufen.',
  'auth.err.rateLimited': 'Zu viele Versuche. Bitte warte einen Moment.',
  'auth.err.network': 'Keine Verbindung. Bitte prüfe dein Internet.',
  'auth.err.generic': 'Anmeldung fehlgeschlagen. Bitte versuche es erneut.',

  // Home
  'home.greeting': 'Hallo, {name}!',
  'home.greetingNoName': 'Willkommen!',
  'home.yourPackage': 'Dein Paket',
  'home.yourPackages': 'Deine Pakete',
  'home.noPackage': 'Noch kein Paket zugewiesen.',
  'home.currentTopic': 'Aktuelle Theorieklasse',
  'home.noTopic': 'Noch keine Theorieklasse zugewiesen.',
  'home.nextAppointment': 'Nächster Termin',
  'home.noAppointment': 'Kein Termin geplant.',
  'home.unread': '{count} neue Mitteilungen',
  'home.viewAll': 'Alle ansehen',

  // Notifications
  'notif.title': 'Mitteilungen',
  'notif.empty': 'Keine Mitteilungen.',
  'notif.markAllRead': 'Alle als gelesen markieren',
  'notif.new': 'Neu',

  // Theory
  'theory.title': 'Theoriethemen',
  'theory.subtitle': 'Die 14 Pflicht-Theoriethemen der Grundausbildung.',
  'theory.current': 'Aktuell',
  'theory.topicN': 'Thema {n}',

  // Schedule
  'schedule.title': 'Deine Termine',
  'schedule.empty': 'Keine anstehenden Termine.',
  'schedule.past': 'Vergangen',
  'schedule.upcoming': 'Anstehend',
  'schedule.at': 'um',
  'schedule.location': 'Ort',

  // Settings
  'settings.title': 'Einstellungen',
  'settings.language': 'Sprache',
  'settings.german': 'Deutsch',
  'settings.english': 'Englisch',
  'settings.account': 'Konto',
  'settings.signOut': 'Abmelden',
  'settings.role': 'Rolle',
  'settings.adminArea': 'Admin-Bereich',

  // Admin
  'admin.title': 'Administration',
  'admin.students': 'Fahrschüler',
  'admin.intake': 'Anmeldungen',
  'admin.notify': 'Mitteilung senden',
  'admin.classes': 'Theorieklassen',
  'admin.addStudent': 'Fahrschüler hinzufügen',
  'admin.editStudent': 'Fahrschüler bearbeiten',
  'admin.firstName': 'Vorname',
  'admin.lastName': 'Nachname',
  'admin.phone': 'Telefon',
  'admin.assignPackages': 'Pakete zuweisen',
  'admin.assignTopic': 'Theorieklasse zuweisen',
  'admin.active': 'Aktiv',
  'admin.noStudents': 'Noch keine Fahrschüler.',
  'admin.intakeEmpty': 'Keine offenen Anmeldungen von der Website.',
  'admin.convert': 'In Fahrschüler umwandeln',
  'admin.dismiss': 'Verwerfen',
  'admin.notifyTo': 'Empfänger',
  'admin.notifyAll': 'Alle Fahrschüler',
  'admin.notifyTitle': 'Titel',
  'admin.notifyBody': 'Nachricht',
  'admin.notifySent': 'Mitteilung gesendet.',
  // Classes
  'admin.newClass': 'Neue Theorieklasse',
  'admin.classTitleDe': 'Titel (Deutsch)',
  'admin.classTitleEn': 'Titel (Englisch)',
  'admin.startsAt': 'Beginn',
  'admin.startsAtHint': 'z. B. 21.12.2026 17:00 · Ende automatisch nach 90 Minuten · Thema wählen füllt die Titel aus',
  'admin.location': 'Ort',
  'admin.topic': 'Thema',
  'admin.createClass': 'Klasse erstellen',
  'admin.noClasses': 'Noch keine Theorieklassen.',
  'admin.enrolled': 'Angemeldete Fahrschüler',
  'admin.badDate': 'Ungültiges Datum. Bitte z. B. 21.12.2026 17:00 eingeben.',
  'admin.plan': 'Paket',
  'admin.noPlan': 'Kein Paket',
  'admin.noTopic': 'Keine Theorieklasse',
  'admin.delete': 'Fahrschüler löschen',
  'admin.deleteConfirm':
    'Diesen Fahrschüler und alle seine Daten wirklich löschen? Das kann nicht rückgängig gemacht werden.',
  'admin.deleted': 'Gelöscht.',
  'admin.enrolledClasses': 'Angemeldete Klassen',
  'admin.noClassesEnrolled': 'In keiner Klasse angemeldet.',
  'admin.searchStudents': 'Fahrschüler suchen…',
  'common.delete': 'Löschen',
  'common.edit': 'Bearbeiten',
  // Student self-service
  'settings.editProfile': 'Profil bearbeiten',
  'settings.deleteAccount': 'Konto löschen',
  'settings.deleteAccountConfirm':
    'Dein Konto und alle zugehörigen Daten werden dauerhaft gelöscht. Fortfahren?',
  'profile.title': 'Profil',
  'profile.saved': 'Profil gespeichert.',
  // Admin: class edit/delete
  'admin.editClass': 'Klasse bearbeiten',
  'admin.deleteClass': 'Klasse löschen',
  'admin.deleteClassConfirm':
    'Diese Theorieklasse löschen? Alle Anmeldungen werden entfernt.',
  // Admin: dashboard stats
  'admin.statPending': 'Offene Anmeldungen',
  'admin.statUpcoming': 'Anstehende Klassen',
  // Admin: notify by class
  'admin.notifyByClass': 'Nach Klasse',
  'admin.selectClass': 'Klasse wählen',
  // Info & contact
  'settings.info': 'Info & Kontakt',
  'info.title': 'Info & Kontakt',
  'info.contact': 'Kontakt',
  'info.call': 'Anrufen',
  'info.whatsapp': 'WhatsApp',
  'info.email': 'E-Mail',
  'info.directions': 'Route',
  'info.hours': 'Öffnungszeiten',
  'info.legal': 'Rechtliches',
  'info.impressum': 'Impressum',
  'info.datenschutz': 'Datenschutz',
  'info.website': 'Website',
  'info.faq': 'Häufige Fragen',
  // Theory progress
  'home.progress': 'Theorie-Fortschritt',
  'theory.done': 'Erledigt',
  'theory.progress': '{done} von {total} Themen erledigt',
  'theory.allDone': 'Alle Themen geschafft! Der Löwe ist stolz. 🦁',
  // Admin notification history
  'admin.history': 'Gesendete Mitteilungen',
  'admin.recipients': '{count} Empfänger',
  'admin.historyEmpty': 'Noch keine Mitteilungen gesendet.',
  // Class reminder (local notification)
  'reminder.title': 'Erinnerung: Theoriestunde',
  'reminder.body': '{title} startet um {time}.',
  'common.yes': 'Ja',
  'common.no': 'Nein',
  // Documents
  'home.documents': 'Dokumente',
  'documents.title': 'Dokumente',
  'documents.empty': 'Keine Dokumente vorhanden.',
  'documents.upload': 'Dokument hochladen',
  'documents.docTitle': 'Titel',
  'documents.pickFile': 'PDF auswählen',
  'documents.uploaded': 'Hochgeladen.',
  'admin.documents': 'Dokumente',
  // RSVP / attendance / calendar
  'schedule.rsvp': 'Teilnahme?',
  'schedule.addCalendar': 'Zum Kalender',
  'admin.attendance': '{yes} Zusagen · {no} Absagen',
  'admin.spots': '{n} Platz gesichert',
  'admin.spotsMany': '{n} Plätze gesichert',
  'admin.spotList': 'Kommen ({n})',
  'admin.spotNone': 'Noch hat niemand einen Platz gesichert.',
  // Biometric
  'settings.biometric': 'App-Sperre (Face ID / Fingerabdruck)',
  // Chat
  'home.messages': 'Nachrichten',
  'chat.title': 'Nachrichten',
  'chat.withSchool': 'Fahrschule Abgefahrn',
  'chat.placeholder': 'Nachricht schreiben…',
  'chat.empty': 'Noch keine Nachrichten. Schreib der Fahrschule!',
  'admin.chat': 'Nachrichten',
  'admin.chatEmpty': 'Noch keine Unterhaltungen.',
  // Appointments (student bookings)
  'appt.mine': 'Meine Termine',
  'appt.add': 'Termin buchen',
  'appt.title': 'Art (z. B. Fahrstunde)',
  'appt.date': 'Datum',
  'appt.from': 'Von',
  'appt.to': 'Bis',
  'appt.note': 'Notiz',
  'appt.book': 'Buchen',
  'appt.booked': 'Termin gebucht.',
  'appt.cancel': 'Absagen',
  'appt.badTime': 'Bitte gültiges Datum und Uhrzeit angeben (z. B. 2026-08-20 und 12:00 / 14:00).',
  'appt.status.requested': 'Angefragt',
  'appt.status.confirmed': 'Bestätigt',
  'appt.status.cancelled': 'Abgesagt',
  'appt.defaultTitle': 'Fahrstunde',
  'admin.appointments': 'Termine',
  'admin.apptEmpty': 'Keine Termine gebucht.',
  'admin.confirm': 'Bestätigen',
  // Availability slots
  'appt.available': 'Verfügbare Termine',
  'appt.freeForm': 'Eigenen Termin anfragen',
  'appt.slotBooked': 'Termin gebucht.',
  'appt.slotFull': 'Dieser Termin ist leider schon vergeben.',
  'admin.availability': 'Verfügbarkeit',
  'admin.newSlot': 'Termin freigeben',
  'admin.capacity': 'Plätze',
  'admin.slotCount': '{booked}/{capacity} gebucht',
  'admin.slotsEmpty': 'Keine freien Termine. Gib Zeiten frei, die Fahrschüler buchen können.',
  'admin.createSlot': 'Freigeben',
  // Progress tracker
  'home.progressCard': 'Fortschritt',
  'progress.title': 'Mein Fortschritt',
  'progress.overall': 'Fortschritt zum Führerschein',
  'progress.topics': 'Theoriethemen',
  'progress.lessons': 'Fahrstunden',
  'progress.special': 'Sonderfahrten',
  'progress.autobahn': 'Autobahn',
  'progress.night': 'Nachtfahrt',
  'progress.overland': 'Überlandfahrt',
  // Exam + motivation
  'home.exam': 'Prüfung',
  'exam.title': 'Prüfung',
  'exam.theory': 'Theorieprüfung',
  'exam.practical': 'Praktische Prüfung',
  'exam.dateHint': 'Format: JJJJ-MM-TT',
  'exam.countdown': 'Noch {days} Tage',
  'exam.today': 'Heute!',
  'exam.passedQ': 'Bestanden?',
  'exam.motivationTitle': 'Noch {days} Tage 🚗',
  'exam.congrats': 'Herzlichen Glückwunsch! 🎉',
  'exam.congratsBody': 'Du hast bestanden! Der Löwe ist stolz auf dich. 🦁',
  'exam.notPassed': 'Kein Problem – beim nächsten Mal klappt es! 💪',
  // Onboarding + WhatsApp
  'onboarding.welcome': 'Willkommen bei Abgefahrn',
  'onboarding.subtitle': 'Deine Fahrschule – jetzt in deiner Tasche. Theorieplan, Fortschritt, Termine und mehr.',
  'onboarding.start': 'Los geht’s',
  'home.askUs': 'Frag uns alles',
  // Admin motivation pool
  'admin.motivation': 'Motivations-Pool',
  'admin.motivationEmpty': 'Noch keine Nachrichten.',
  'admin.msgDe': 'Nachricht (Deutsch)',
  'admin.msgEn': 'Nachricht (Englisch)',
  'admin.addMessage': 'Nachricht hinzufügen',
}

const EN: Dict = {
  'app.name': 'Fahrschule Abgefahrn',
  'common.loading': 'Loading…',
  'common.retry': 'Try again',
  'common.save': 'Save',
  'common.cancel': 'Cancel',
  'common.close': 'Close',
  'common.back': 'Back',
  'common.next': 'Next',
  'common.send': 'Send',
  'common.search': 'Search',
  'common.none': 'None',
  'common.empty': 'Nothing here',
  'common.error': 'Something went wrong.',
  'common.required': 'Required',
  'common.optional': 'Optional',
  'common.saved': 'Saved.',

  'tabs.home': 'Home',
  'tabs.notifications': 'Notifications',
  'tabs.theory': 'Theory',
  'tabs.schedule': 'Schedule',
  'tabs.settings': 'Settings',

  'auth.title': 'Sign in',
  'auth.subtitle': 'Sign in with your email address.',
  'auth.email': 'Email address',
  'auth.emailPlaceholder': 'name@example.com',
  'auth.sendCode': 'Send code',
  'auth.codeSentTitle': 'Enter code',
  'auth.codeSentSubtitle': 'We sent a 6-digit code to {email}.',
  'auth.code': '6-digit code',
  'auth.verify': 'Sign in',
  'auth.resend': 'Resend code',
  'auth.changeEmail': 'Change email',
  'auth.checkSpam': "Didn't get an email? Check your spam folder too.",
  'auth.err.notRegistered':
    'This email is not registered. Please contact your driving school.',
  'auth.err.invalidCode': 'The code is invalid or has expired.',
  'auth.err.rateLimited': 'Too many attempts. Please wait a moment.',
  'auth.err.network': 'No connection. Please check your internet.',
  'auth.err.generic': 'Sign-in failed. Please try again.',

  'home.greeting': 'Hi, {name}!',
  'home.greetingNoName': 'Welcome!',
  'home.yourPackage': 'Your package',
  'home.yourPackages': 'Your packages',
  'home.noPackage': 'No package assigned yet.',
  'home.currentTopic': 'Current theory class',
  'home.noTopic': 'No theory class assigned yet.',
  'home.nextAppointment': 'Next appointment',
  'home.noAppointment': 'No appointment scheduled.',
  'home.unread': '{count} new notifications',
  'home.viewAll': 'View all',

  'notif.title': 'Notifications',
  'notif.empty': 'No notifications.',
  'notif.markAllRead': 'Mark all as read',
  'notif.new': 'New',

  'theory.title': 'Theory topics',
  'theory.subtitle': 'The 14 mandatory theory topics of basic training.',
  'theory.current': 'Current',
  'theory.topicN': 'Topic {n}',

  'schedule.title': 'Your appointments',
  'schedule.empty': 'No upcoming appointments.',
  'schedule.past': 'Past',
  'schedule.upcoming': 'Upcoming',
  'schedule.at': 'at',
  'schedule.location': 'Location',

  'settings.title': 'Settings',
  'settings.language': 'Language',
  'settings.german': 'German',
  'settings.english': 'English',
  'settings.account': 'Account',
  'settings.signOut': 'Sign out',
  'settings.role': 'Role',
  'settings.adminArea': 'Admin area',

  'admin.title': 'Administration',
  'admin.students': 'Students',
  'admin.intake': 'Sign-ups',
  'admin.notify': 'Send notification',
  'admin.classes': 'Theory classes',
  'admin.addStudent': 'Add student',
  'admin.editStudent': 'Edit student',
  'admin.firstName': 'First name',
  'admin.lastName': 'Last name',
  'admin.phone': 'Phone',
  'admin.assignPackages': 'Assign packages',
  'admin.assignTopic': 'Assign theory class',
  'admin.active': 'Active',
  'admin.noStudents': 'No students yet.',
  'admin.intakeEmpty': 'No pending sign-ups from the website.',
  'admin.convert': 'Convert to student',
  'admin.dismiss': 'Dismiss',
  'admin.notifyTo': 'Recipient',
  'admin.notifyAll': 'All students',
  'admin.notifyTitle': 'Title',
  'admin.notifyBody': 'Message',
  'admin.notifySent': 'Notification sent.',
  'admin.newClass': 'New theory class',
  'admin.classTitleDe': 'Title (German)',
  'admin.classTitleEn': 'Title (English)',
  'admin.startsAt': 'Starts at',
  'admin.startsAtHint': 'e.g. 21.12.2026 17:00 · ends automatically after 90 minutes · picking a topic fills in the titles',
  'admin.location': 'Location',
  'admin.topic': 'Topic',
  'admin.createClass': 'Create class',
  'admin.noClasses': 'No theory classes yet.',
  'admin.enrolled': 'Enrolled students',
  'admin.badDate': 'Invalid date. Please enter e.g. 21.12.2026 17:00.',
  'admin.plan': 'Package',
  'admin.noPlan': 'No package',
  'admin.noTopic': 'No theory class',
  'admin.delete': 'Delete student',
  'admin.deleteConfirm':
    'Delete this student and all their data? This cannot be undone.',
  'admin.deleted': 'Deleted.',
  'admin.enrolledClasses': 'Enrolled classes',
  'admin.noClassesEnrolled': 'Not enrolled in any class.',
  'admin.searchStudents': 'Search students…',
  'common.delete': 'Delete',
  'common.edit': 'Edit',
  'settings.editProfile': 'Edit profile',
  'settings.deleteAccount': 'Delete account',
  'settings.deleteAccountConfirm':
    'Your account and all associated data will be permanently deleted. Continue?',
  'profile.title': 'Profile',
  'profile.saved': 'Profile saved.',
  'admin.editClass': 'Edit class',
  'admin.deleteClass': 'Delete class',
  'admin.deleteClassConfirm':
    'Delete this theory class? All enrollments will be removed.',
  'admin.statPending': 'Pending sign-ups',
  'admin.statUpcoming': 'Upcoming classes',
  'admin.notifyByClass': 'By class',
  'admin.selectClass': 'Select class',
  'settings.info': 'Info & Contact',
  'info.title': 'Info & Contact',
  'info.contact': 'Contact',
  'info.call': 'Call',
  'info.whatsapp': 'WhatsApp',
  'info.email': 'Email',
  'info.directions': 'Directions',
  'info.hours': 'Opening hours',
  'info.legal': 'Legal',
  'info.impressum': 'Imprint',
  'info.datenschutz': 'Privacy policy',
  'info.website': 'Website',
  'info.faq': 'FAQ',
  'home.progress': 'Theory progress',
  'theory.done': 'Done',
  'theory.progress': '{done} of {total} topics done',
  'theory.allDone': 'All topics done! The lion is proud. 🦁',
  'admin.history': 'Sent notifications',
  'admin.recipients': '{count} recipients',
  'admin.historyEmpty': 'No notifications sent yet.',
  'reminder.title': 'Reminder: theory class',
  'reminder.body': '{title} starts at {time}.',
  'common.yes': 'Yes',
  'common.no': 'No',
  'home.documents': 'Documents',
  'documents.title': 'Documents',
  'documents.empty': 'No documents yet.',
  'documents.upload': 'Upload document',
  'documents.docTitle': 'Title',
  'documents.pickFile': 'Choose PDF',
  'documents.uploaded': 'Uploaded.',
  'admin.documents': 'Documents',
  'schedule.rsvp': 'Attending?',
  'schedule.addCalendar': 'Add to calendar',
  'admin.attendance': '{yes} yes · {no} no',
  'admin.spots': '{n} spot saved',
  'admin.spotsMany': '{n} spots saved',
  'admin.spotList': 'Coming ({n})',
  'admin.spotNone': 'Nobody has saved a spot yet.',
  'settings.biometric': 'App lock (Face ID / fingerprint)',
  'home.messages': 'Messages',
  'chat.title': 'Messages',
  'chat.withSchool': 'Fahrschule Abgefahrn',
  'chat.placeholder': 'Write a message…',
  'chat.empty': 'No messages yet. Message the school!',
  'admin.chat': 'Messages',
  'admin.chatEmpty': 'No conversations yet.',
  'appt.mine': 'My appointments',
  'appt.add': 'Book appointment',
  'appt.title': 'Type (e.g. driving lesson)',
  'appt.date': 'Date',
  'appt.from': 'From',
  'appt.to': 'To',
  'appt.note': 'Note',
  'appt.book': 'Book',
  'appt.booked': 'Appointment booked.',
  'appt.cancel': 'Cancel',
  'appt.badTime': 'Please enter a valid date and time (e.g. 2026-08-20 and 12:00 / 14:00).',
  'appt.status.requested': 'Requested',
  'appt.status.confirmed': 'Confirmed',
  'appt.status.cancelled': 'Cancelled',
  'appt.defaultTitle': 'Driving lesson',
  'admin.appointments': 'Appointments',
  'admin.apptEmpty': 'No appointments booked.',
  'admin.confirm': 'Confirm',
  'appt.available': 'Available slots',
  'appt.freeForm': 'Request your own time',
  'appt.slotBooked': 'Appointment booked.',
  'appt.slotFull': 'Sorry, this slot is already taken.',
  'admin.availability': 'Availability',
  'admin.newSlot': 'Open a slot',
  'admin.capacity': 'Capacity',
  'admin.slotCount': '{booked}/{capacity} booked',
  'admin.slotsEmpty': 'No open slots. Open times that students can book.',
  'admin.createSlot': 'Open slot',
  'home.progressCard': 'Progress',
  'progress.title': 'My progress',
  'progress.overall': 'Progress towards your license',
  'progress.topics': 'Theory topics',
  'progress.lessons': 'Driving lessons',
  'progress.special': 'Special drives',
  'progress.autobahn': 'Motorway',
  'progress.night': 'Night drive',
  'progress.overland': 'Country road',
  'home.exam': 'Exam',
  'exam.title': 'Exam',
  'exam.theory': 'Theory exam',
  'exam.practical': 'Practical exam',
  'exam.dateHint': 'Format: YYYY-MM-DD',
  'exam.countdown': '{days} days to go',
  'exam.today': 'Today!',
  'exam.passedQ': 'Passed?',
  'exam.motivationTitle': '{days} days to go 🚗',
  'exam.congrats': 'Congratulations! 🎉',
  'exam.congratsBody': 'You passed! The lion is proud of you. 🦁',
  'exam.notPassed': 'No worries — you’ll nail it next time! 💪',
  'onboarding.welcome': 'Welcome to Abgefahrn',
  'onboarding.subtitle': 'Your driving school — now in your pocket. Theory plan, progress, appointments and more.',
  'onboarding.start': 'Get started',
  'home.askUs': 'Ask us anything',
  'admin.motivation': 'Motivation pool',
  'admin.motivationEmpty': 'No messages yet.',
  'admin.msgDe': 'Message (German)',
  'admin.msgEn': 'Message (English)',
  'admin.addMessage': 'Add message',
}

// v2 (Figma redesign) keys are merged on top; per-area files live in ./v2.
const DICTIONARY: Record<Locale, Dict> = { de: { ...DE, ...V2.de }, en: { ...EN, ...V2.en } }

function interpolate(s: string, vars?: Record<string, string | number>): string {
  if (!vars) return s
  return s.replace(/\{(\w+)\}/g, (_, k) =>
    vars[k] != null ? String(vars[k]) : `{${k}}`,
  )
}

interface I18nContextValue {
  locale: Locale
  setLocale: (l: Locale) => void
  t: (key: string, vars?: Record<string, string | number>) => string
}

const I18nContext = createContext<I18nContextValue | null>(null)

export function I18nProvider({ children }: { children: React.ReactNode }) {
  const [locale, setLocaleState] = useState<Locale>('de') // German default

  useEffect(() => {
    let alive = true
    AsyncStorage.getItem(STORAGE_KEY)
      .then((s) => {
        if (alive && (s === 'de' || s === 'en')) setLocaleState(s)
      })
      .catch(() => {})
    return () => {
      alive = false
    }
  }, [])

  const setLocale = useCallback((l: Locale) => {
    setLocaleState(l)
    AsyncStorage.setItem(STORAGE_KEY, l).catch(() => {})
  }, [])

  const t = useCallback(
    (key: string, vars?: Record<string, string | number>) => {
      const raw = DICTIONARY[locale][key] ?? DICTIONARY.en[key] ?? key
      return interpolate(raw, vars)
    },
    [locale],
  )

  const value = useMemo(
    () => ({ locale, setLocale, t }),
    [locale, setLocale, t],
  )

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>
}

export function useTranslation(): I18nContextValue {
  const ctx = useContext(I18nContext)
  if (!ctx) {
    // Safe fallback (German) if used outside the provider.
    return {
      locale: 'de',
      setLocale: () => {},
      t: (key) => DICTIONARY.de[key] ?? key,
    }
  }
  return ctx
}

/**
 * Convenience for inline strings that don't warrant a dictionary key.
 * const L = useL(); L('Hallo', 'Hello')
 */
export function useL() {
  const { locale } = useTranslation()
  return (de: string, en: string) => (locale === 'de' ? de : en)
}

/** Shorthand: const t = useT(); t('home.greeting', { name }) */
export function useT() {
  return useTranslation().t
}
