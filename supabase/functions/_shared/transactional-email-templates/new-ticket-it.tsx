/// <reference types="npm:@types/react@18.3.1" />
import * as React from 'npm:react@18.3.1'
import {
  Body, Container, Head, Heading, Html, Preview, Text, Button, Hr, Section,
} from 'npm:@react-email/components@0.0.22'
import type { TemplateEntry } from './registry.ts'

const SITE_NAME = "Senstock IT Guardian"

interface NewTicketITProps {
  ticketNumber?: string
  subject?: string
  category?: string
  priority?: string
  department?: string
  requesterName?: string
  requesterEmail?: string
  description?: string
  slaResponse?: string
  slaResolution?: string
  ticketUrl?: string
}

const priorityColors: Record<string, string> = {
  critical: '#DC2626',
  high: '#EA580C',
  normal: '#16A34A',
  low: '#2563EB',
}

const priorityLabels: Record<string, string> = {
  critical: '🔴 Critique',
  high: '🟠 Haute',
  normal: '🟢 Normale',
  low: '🔵 Faible',
}

const NewTicketITEmail = (props: NewTicketITProps) => {
  const priority = props.priority || 'normal'
  return (
    <Html lang="fr" dir="ltr">
      <Head />
      <Preview>Nouveau ticket #{props.ticketNumber || '—'} — {props.subject || 'Sans titre'}</Preview>
      <Body style={main}>
        <Container style={container}>
          <Section style={header}>
            <Heading style={h1}>{SITE_NAME}</Heading>
          </Section>

          <Heading style={h2}>🎫 Nouveau ticket créé</Heading>

          <Section style={infoBox}>
            <Text style={infoRow}><strong>N° Ticket :</strong> #{props.ticketNumber || '—'}</Text>
            <Text style={infoRow}><strong>Titre :</strong> {props.subject || 'Sans titre'}</Text>
            <Text style={infoRow}><strong>Catégorie :</strong> {props.category || '—'}</Text>
            <Text style={infoRow}>
              <strong>Priorité :</strong>{' '}
              <span style={{ color: priorityColors[priority] || '#000' }}>
                {priorityLabels[priority] || priority}
              </span>
            </Text>
            <Text style={infoRow}><strong>Département :</strong> {props.department || '—'}</Text>
            <Text style={infoRow}><strong>Demandeur :</strong> {props.requesterName || '—'} ({props.requesterEmail || '—'})</Text>
          </Section>

          <Hr style={divider} />

          <Text style={label}>Description :</Text>
          <Text style={descriptionText}>{props.description || 'Aucune description fournie.'}</Text>

          <Hr style={divider} />

          <Section style={slaBox}>
            <Text style={slaTitle}>⏱ SLA applicable</Text>
            <Text style={slaDetail}>Réponse : {props.slaResponse || '—'}</Text>
            <Text style={slaDetail}>Résolution : {props.slaResolution || '—'}</Text>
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
}

export const template = {
  component: NewTicketITEmail,
  subject: (data: Record<string, any>) =>
    `🎫 Nouveau ticket #${data.ticketNumber || '—'} — ${data.priority === 'critical' ? '🔴 CRITIQUE' : data.subject || 'Nouveau ticket'}`,
  displayName: 'Notification nouveau ticket (équipe IT)',
  previewData: {
    ticketNumber: '1042',
    subject: 'Imprimante en panne — bureau 302',
    category: 'Matériel',
    priority: 'high',
    department: 'Commercial',
    requesterName: 'Aminata Diallo',
    requesterEmail: 'aminata@senstock.com',
    description: 'L\'imprimante HP du bureau 302 ne répond plus depuis ce matin. Le voyant rouge clignote.',
    slaResponse: '1h',
    slaResolution: '24h',
    ticketUrl: 'https://example.com/tickets/1042',
  },
} satisfies TemplateEntry

const main = { backgroundColor: '#ffffff', fontFamily: "'Segoe UI', Arial, sans-serif" }
const container = { padding: '0', maxWidth: '600px', margin: '0 auto' }
const header = { backgroundColor: 'hsl(210, 100%, 50%)', padding: '20px 25px', borderRadius: '8px 8px 0 0' }
const h1 = { fontSize: '20px', fontWeight: 'bold' as const, color: '#ffffff', margin: '0' }
const h2 = { fontSize: '20px', fontWeight: 'bold' as const, color: '#1a1a2e', margin: '25px 25px 15px' }
const infoBox = { backgroundColor: '#f0f7ff', padding: '15px 20px', borderRadius: '8px', margin: '0 25px' }
const infoRow = { fontSize: '14px', color: '#333', margin: '4px 0', lineHeight: '1.6' }
const divider = { borderColor: '#e5e7eb', margin: '20px 25px' }
const label = { fontSize: '14px', fontWeight: 'bold' as const, color: '#333', margin: '0 25px 5px' }
const descriptionText = { fontSize: '14px', color: '#555', lineHeight: '1.6', margin: '0 25px', padding: '12px 15px', backgroundColor: '#f9fafb', borderRadius: '6px', borderLeft: '3px solid hsl(210, 100%, 50%)' }
const slaBox = { backgroundColor: '#fffbeb', padding: '12px 20px', borderRadius: '8px', margin: '0 25px', border: '1px solid #fde68a' }
const slaTitle = { fontSize: '14px', fontWeight: 'bold' as const, color: '#92400e', margin: '0 0 5px' }
const slaDetail = { fontSize: '13px', color: '#78350f', margin: '2px 0' }
const button = { backgroundColor: 'hsl(210, 100%, 50%)', color: '#ffffff', padding: '12px 24px', borderRadius: '8px', fontSize: '14px', fontWeight: 'bold' as const, textDecoration: 'none' }
const footer = { fontSize: '12px', color: '#999', margin: '30px 25px 20px', textAlign: 'center' as const }
