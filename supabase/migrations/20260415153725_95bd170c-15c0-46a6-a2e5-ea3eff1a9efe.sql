
-- Create function to auto-generate notifications on ticket changes
CREATE OR REPLACE FUNCTION public.notify_ticket_changes()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  ticket_link TEXT;
  requester UUID;
  assignee UUID;
  notif_title TEXT;
  notif_message TEXT;
  notif_type TEXT;
BEGIN
  ticket_link := '/tickets/' || NEW.id;
  requester := NEW.requester_id;
  assignee := NEW.assigned_to;

  -- Ticket assigned or reassigned
  IF (OLD.assigned_to IS DISTINCT FROM NEW.assigned_to) AND NEW.assigned_to IS NOT NULL THEN
    INSERT INTO public.notifications (user_id, type, title, message, link)
    VALUES (NEW.assigned_to, 'ticket', 
            'Ticket #' || NEW.ticket_number || ' assigné',
            'Le ticket "' || NEW.subject || '" vous a été assigné.', ticket_link);
    
    IF requester IS DISTINCT FROM NEW.assigned_to THEN
      INSERT INTO public.notifications (user_id, type, title, message, link)
      VALUES (requester, 'info', 
              'Ticket #' || NEW.ticket_number || ' pris en charge', 
              'Votre ticket "' || NEW.subject || '" a été assigné à un technicien.', ticket_link);
    END IF;
  END IF;

  -- Status changed
  IF OLD.status IS DISTINCT FROM NEW.status THEN
    notif_type := CASE 
      WHEN NEW.status IN ('resolved', 'closed') THEN 'success'
      WHEN NEW.status = 'reopened' THEN 'warning'
      ELSE 'info'
    END;
    notif_title := 'Ticket #' || NEW.ticket_number || ' — ' || NEW.status;
    notif_message := 'Le statut de "' || NEW.subject || '" est passé de ' || OLD.status || ' à ' || NEW.status || '.';

    INSERT INTO public.notifications (user_id, type, title, message, link)
    VALUES (requester, notif_type, notif_title, notif_message, ticket_link);

    IF assignee IS NOT NULL AND assignee IS DISTINCT FROM requester THEN
      INSERT INTO public.notifications (user_id, type, title, message, link)
      VALUES (assignee, notif_type, notif_title, notif_message, ticket_link);
    END IF;
  END IF;

  -- Priority changed
  IF OLD.priority IS DISTINCT FROM NEW.priority THEN
    notif_type := CASE WHEN NEW.priority IN ('critical', 'high') THEN 'warning' ELSE 'info' END;
    notif_title := 'Priorité changée — Ticket #' || NEW.ticket_number;
    notif_message := '"' || NEW.subject || '" : ' || OLD.priority || ' → ' || NEW.priority;

    IF assignee IS NOT NULL THEN
      INSERT INTO public.notifications (user_id, type, title, message, link)
      VALUES (assignee, notif_type, notif_title, notif_message, ticket_link);
    END IF;
    IF requester IS DISTINCT FROM assignee THEN
      INSERT INTO public.notifications (user_id, type, title, message, link)
      VALUES (requester, notif_type, notif_title, notif_message, ticket_link);
    END IF;
  END IF;

  -- SLA breached
  IF (OLD.sla_breached IS DISTINCT FROM NEW.sla_breached) AND NEW.sla_breached = true THEN
    IF assignee IS NOT NULL THEN
      INSERT INTO public.notifications (user_id, type, title, message, link)
      VALUES (assignee, 'error', 
              '⚠️ SLA dépassé — Ticket #' || NEW.ticket_number,
              'Le ticket "' || NEW.subject || '" a dépassé son SLA !', ticket_link);
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

CREATE TRIGGER trigger_notify_ticket_changes
AFTER UPDATE ON public.tickets
FOR EACH ROW
EXECUTE FUNCTION public.notify_ticket_changes();

-- Notify admins/managers on new ticket
CREATE OR REPLACE FUNCTION public.notify_new_ticket()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  ticket_link TEXT;
  admin_row RECORD;
BEGIN
  ticket_link := '/tickets/' || NEW.id;
  
  FOR admin_row IN 
    SELECT user_id FROM public.user_roles WHERE role IN ('admin', 'manager_it')
  LOOP
    IF admin_row.user_id IS DISTINCT FROM NEW.requester_id THEN
      INSERT INTO public.notifications (user_id, type, title, message, link)
      VALUES (admin_row.user_id, 'ticket', 
              'Nouveau ticket #' || NEW.ticket_number,
              '"' || NEW.subject || '" — Priorité: ' || NEW.priority,
              ticket_link);
    END IF;
  END LOOP;

  RETURN NEW;
END;
$$;

CREATE TRIGGER trigger_notify_new_ticket
AFTER INSERT ON public.tickets
FOR EACH ROW
EXECUTE FUNCTION public.notify_new_ticket();

-- Notify on new comment
CREATE OR REPLACE FUNCTION public.notify_new_comment()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  ticket_rec RECORD;
  ticket_link TEXT;
BEGIN
  SELECT id, ticket_number, subject, requester_id, assigned_to 
  INTO ticket_rec FROM public.tickets WHERE id = NEW.ticket_id;
  
  ticket_link := '/tickets/' || ticket_rec.id;

  IF ticket_rec.requester_id IS DISTINCT FROM NEW.author_id THEN
    INSERT INTO public.notifications (user_id, type, title, message, link)
    VALUES (ticket_rec.requester_id, 'info',
            'Nouveau commentaire — Ticket #' || ticket_rec.ticket_number,
            LEFT(NEW.content, 100), ticket_link);
  END IF;

  IF ticket_rec.assigned_to IS NOT NULL 
     AND ticket_rec.assigned_to IS DISTINCT FROM NEW.author_id 
     AND ticket_rec.assigned_to IS DISTINCT FROM ticket_rec.requester_id THEN
    INSERT INTO public.notifications (user_id, type, title, message, link)
    VALUES (ticket_rec.assigned_to, 'info',
            'Nouveau commentaire — Ticket #' || ticket_rec.ticket_number,
            LEFT(NEW.content, 100), ticket_link);
  END IF;

  RETURN NEW;
END;
$$;

CREATE TRIGGER trigger_notify_new_comment
AFTER INSERT ON public.ticket_comments
FOR EACH ROW
EXECUTE FUNCTION public.notify_new_comment();
