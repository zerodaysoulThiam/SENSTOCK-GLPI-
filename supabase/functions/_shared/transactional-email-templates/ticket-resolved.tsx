/// <reference types="npm:@types/react@18.3.1" />
import * as React from 'npm:react@18.3.1'
import {
  Body, Container, Head, Heading, Html, Preview, Text, Button, Hr, Section,
} from 'npm:@react-email/components@0.0.22'
import type { TemplateEntry } from './registry.ts'

const SITE_NAME = "Senstock IT Guardian"

interface TicketResolvedProps {
  ticketNumber?: string
  subject?: string
  resolutionNote?: string
  resolvedBy?: string
  ticketUrl?: string
}

const TicketResolvedEmail = (props: TicketResolvedProps) => (
  <Html lang="fr" dir="ltr">
    <Head />
    <Preview>Votre ticket #{props.ticketNumber || '—'} a été résolu</Preview>
    <Body style={main}>
      <Container style={container}>
        <Section style={header}>
          <Heading style={h1}>{SITE_NAME}</Heading>
        </Section>

        <Heading style={h2}>✅ Votre ticket a été résolu</Heading>

        <Section style={infoBox}>
          <Text style={infoRow}><strong>N° Ticket :</strong> #{props.ticketNumber || '—'}</Text>
          <Text style={infoRow}><strong>Titre :</strong> {props.subject || '—'}</Text>
          <Text style={infoRow}><strong>Résolu par :</strong> {props.resolvedBy || 'Équipe IT'}</Text>
        </Section>

        {props.resolutionNote && (
          <>
            <Hr style={divider} />
            <Text style={label}>Note de résolution :</Text>
            <Text style={descriptionText}>{props.resolutionNote}</Text>
          </>
        )}

        <Section style={satisfactionBox}>
          <Text style={satisfactionTitle}>💬 Êtes-vous satisfait ?</Text>
          <Text style={satisfactionText}>
            Connectez-vous à la plateforme pour évaluer la résolution de votre ticket et laisser un commentaire.
          </Text>
        </Section>

        {props.ticketUrl && (
          <Section style={{ textAlign: 'center' as const, margin: '25px 0' }}>
            <Button style={button} href={props.ticketUrl}>
              Voir le ticket
            </Button>
          </Section>
        )}

        <Text style={footer}>
          Cet email a été envoyé automatiquement par {SITE_NAME}.
        </Text>
      </Container>
    </Body>
  </Html>
)

export const template = {
  component: TicketResolvedEmail,
  subject: (data: Record<string, any>) =>
    `✅ Ticket #${data.ticketNumber || '—'} résolu — ${data.subject || ''}`,
  displayName: 'Notification ticket résolu (utilisateur)',
  previewData: {
    ticketNumber: '1042',
    subject: 'Imprimante en panne — bureau 302',
    resolutionNote: 'L\'imprimante a été redémarrée et le toner remplacé. Tout fonctionne correctement.',
    resolvedBy: 'Moussa Ndiaye',
    ticketUrl: 'https://example.com/tickets/1042',
  },
} satisfies TemplateEntry

const main = { backgroundColor: '#ffffff', fontFamily: "'Segoe UI', Arial, sans-serif" }
const container = { padding: '0', maxWidth: '600px', margin: '0 auto' }
const header = { backgroundColor: 'hsl(210, 100%, 50%)', padding: '20px 25px', borderRadius: '8px 8px 0 0' }
const h1 = { fontSize: '20px', fontWeight: 'bold' as const, color: '#ffffff', margin: '0' }
const h2 = { fontSize: '20px', fontWeight: 'bold' as const, color: '#1a1a2e', margin: '25px 25px 15px' }
const infoBox = { backgroundColor: '#f0fdf4', padding: '15px 20px', borderRadius: '8px', margin: '0 25px' }
const infoRow = { fontSize: '14px', color: '#333', margin: '4px 0', lineHeight: '1.6' }
const divider = { borderColor: '#e5e7eb', margin: '20px 25px' }
const label = { fontSize: '14px', fontWeight: 'bold' as const, color: '#333', margin: '0 25px 5px' }
const descriptionText = { fontSize: '14px', color: '#555', lineHeight: '1.6', margin: '0 25px', padding: '12px 15px', backgroundColor: '#f9fafb', borderRadius: '6px', borderLeft: '3px solid hsl(142, 72%, 42%)' }
const satisfactionBox = { backgroundColor: '#f0f7ff', padding: '15px 20px', borderRadius: '8px', margin: '20px 25px 0', border: '1px solid #bfdbfe' }
const satisfactionTitle = { fontSize: '14px', fontWeight: 'bold' as const, color: '#1e40af', margin: '0 0 5px' }
const satisfactionText = { fontSize: '13px', color: '#1e3a5f', margin: '0' }
const button = { backgroundColor: 'hsl(210, 100%, 50%)', color: '#ffffff', padding: '12px 24px', borderRadius: '8px', fontSize: '14px', fontWeight: 'bold' as const, textDecoration: 'none' }
const footer = { fontSize: '12px', color: '#999', margin: '30px 25px 20px', textAlign: 'center' as const }
