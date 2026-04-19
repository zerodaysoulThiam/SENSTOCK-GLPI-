
-- 1. Ticket Tasks (sous-tâches)
CREATE TABLE public.ticket_tasks (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  ticket_id UUID NOT NULL REFERENCES public.tickets(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  description TEXT DEFAULT '',
  assigned_to UUID,
  status TEXT NOT NULL DEFAULT 'todo' CHECK (status IN ('todo', 'in_progress', 'done')),
  estimated_duration_minutes INTEGER,
  actual_duration_minutes INTEGER,
  due_date TIMESTAMP WITH TIME ZONE,
  created_by UUID NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

ALTER TABLE public.ticket_tasks ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view tasks on accessible tickets" ON public.ticket_tasks
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM tickets t WHERE t.id = ticket_tasks.ticket_id
      AND (t.requester_id = auth.uid() OR t.assigned_to = auth.uid()
        OR has_role(auth.uid(), 'admin') OR has_role(auth.uid(), 'manager_it') OR has_role(auth.uid(), 'technicien'))
    )
  );

CREATE POLICY "Techs/admins can create tasks" ON public.ticket_tasks
  FOR INSERT WITH CHECK (
    created_by = auth.uid() AND (has_role(auth.uid(), 'admin') OR has_role(auth.uid(), 'manager_it') OR has_role(auth.uid(), 'technicien'))
  );

CREATE POLICY "Techs/admins can update tasks" ON public.ticket_tasks
  FOR UPDATE USING (
    has_role(auth.uid(), 'admin') OR has_role(auth.uid(), 'manager_it') OR has_role(auth.uid(), 'technicien')
  );

CREATE POLICY "Techs/admins can delete tasks" ON public.ticket_tasks
  FOR DELETE USING (
    has_role(auth.uid(), 'admin') OR has_role(auth.uid(), 'manager_it') OR has_role(auth.uid(), 'technicien')
  );

CREATE TRIGGER update_ticket_tasks_updated_at BEFORE UPDATE ON public.ticket_tasks
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- 2. Ticket Solutions
CREATE TABLE public.ticket_solutions (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  ticket_id UUID NOT NULL REFERENCES public.tickets(id) ON DELETE CASCADE,
  solution_type TEXT DEFAULT 'workaround' CHECK (solution_type IN ('workaround', 'definitive', 'escalation')),
  content TEXT NOT NULL,
  kb_article_id UUID REFERENCES public.knowledge_articles(id),
  save_to_kb BOOLEAN DEFAULT false,
  created_by UUID NOT NULL,
  approved_by UUID,
  approved_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

ALTER TABLE public.ticket_solutions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view solutions on accessible tickets" ON public.ticket_solutions
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM tickets t WHERE t.id = ticket_solutions.ticket_id
      AND (t.requester_id = auth.uid() OR t.assigned_to = auth.uid()
        OR has_role(auth.uid(), 'admin') OR has_role(auth.uid(), 'manager_it') OR has_role(auth.uid(), 'technicien'))
    )
  );

CREATE POLICY "Techs/admins can create solutions" ON public.ticket_solutions
  FOR INSERT WITH CHECK (
    created_by = auth.uid() AND (has_role(auth.uid(), 'admin') OR has_role(auth.uid(), 'manager_it') OR has_role(auth.uid(), 'technicien'))
  );

CREATE POLICY "Techs/admins can update solutions" ON public.ticket_solutions
  FOR UPDATE USING (
    has_role(auth.uid(), 'admin') OR has_role(auth.uid(), 'manager_it') OR has_role(auth.uid(), 'technicien')
  );

CREATE TRIGGER update_ticket_solutions_updated_at BEFORE UPDATE ON public.ticket_solutions
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- 3. Ticket Documents
CREATE TABLE public.ticket_documents (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  ticket_id UUID NOT NULL REFERENCES public.tickets(id) ON DELETE CASCADE,
  file_name TEXT NOT NULL,
  file_size INTEGER,
  mime_type TEXT,
  storage_path TEXT NOT NULL,
  uploaded_by UUID NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

ALTER TABLE public.ticket_documents ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view documents on accessible tickets" ON public.ticket_documents
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM tickets t WHERE t.id = ticket_documents.ticket_id
      AND (t.requester_id = auth.uid() OR t.assigned_to = auth.uid()
        OR has_role(auth.uid(), 'admin') OR has_role(auth.uid(), 'manager_it') OR has_role(auth.uid(), 'technicien'))
    )
  );

CREATE POLICY "Authenticated can upload documents" ON public.ticket_documents
  FOR INSERT WITH CHECK (
    uploaded_by = auth.uid() AND EXISTS (
      SELECT 1 FROM tickets t WHERE t.id = ticket_documents.ticket_id
      AND (t.requester_id = auth.uid() OR t.assigned_to = auth.uid()
        OR has_role(auth.uid(), 'admin') OR has_role(auth.uid(), 'manager_it') OR has_role(auth.uid(), 'technicien'))
    )
  );

CREATE POLICY "Techs/admins can delete documents" ON public.ticket_documents
  FOR DELETE USING (
    uploaded_by = auth.uid() OR has_role(auth.uid(), 'admin') OR has_role(auth.uid(), 'manager_it')
  );

-- 4. Ticket History
CREATE TABLE public.ticket_history (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  ticket_id UUID NOT NULL REFERENCES public.tickets(id) ON DELETE CASCADE,
  field_name TEXT NOT NULL,
  old_value TEXT,
  new_value TEXT,
  changed_by UUID NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

ALTER TABLE public.ticket_history ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view history on accessible tickets" ON public.ticket_history
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM tickets t WHERE t.id = ticket_history.ticket_id
      AND (t.requester_id = auth.uid() OR t.assigned_to = auth.uid()
        OR has_role(auth.uid(), 'admin') OR has_role(auth.uid(), 'manager_it') OR has_role(auth.uid(), 'technicien'))
    )
  );

CREATE POLICY "System can insert history" ON public.ticket_history
  FOR INSERT WITH CHECK (changed_by = auth.uid());

-- 5. Notifications
CREATE TABLE public.notifications (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  type TEXT NOT NULL DEFAULT 'info' CHECK (type IN ('info', 'warning', 'success', 'error', 'ticket')),
  title TEXT NOT NULL,
  message TEXT DEFAULT '',
  link TEXT,
  is_read BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own notifications" ON public.notifications
  FOR SELECT USING (user_id = auth.uid());

CREATE POLICY "Users can update own notifications" ON public.notifications
  FOR UPDATE USING (user_id = auth.uid());

CREATE POLICY "System can insert notifications" ON public.notifications
  FOR INSERT WITH CHECK (true);

-- Enable realtime for notifications
ALTER PUBLICATION supabase_realtime ADD TABLE public.notifications;

-- 6. Response Templates
CREATE TABLE public.response_templates (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  title TEXT NOT NULL,
  content TEXT NOT NULL,
  category TEXT DEFAULT 'general',
  is_global BOOLEAN DEFAULT false,
  created_by UUID NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

ALTER TABLE public.response_templates ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated can view templates" ON public.response_templates
  FOR SELECT USING (is_global = true OR created_by = auth.uid());

CREATE POLICY "Techs/admins can create templates" ON public.response_templates
  FOR INSERT WITH CHECK (
    created_by = auth.uid() AND (has_role(auth.uid(), 'admin') OR has_role(auth.uid(), 'manager_it') OR has_role(auth.uid(), 'technicien'))
  );

CREATE POLICY "Owners/admins can update templates" ON public.response_templates
  FOR UPDATE USING (created_by = auth.uid() OR has_role(auth.uid(), 'admin'));

CREATE POLICY "Owners/admins can delete templates" ON public.response_templates
  FOR DELETE USING (created_by = auth.uid() OR has_role(auth.uid(), 'admin'));

CREATE TRIGGER update_response_templates_updated_at BEFORE UPDATE ON public.response_templates
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- 7. Storage bucket for ticket attachments
INSERT INTO storage.buckets (id, name, public) VALUES ('ticket-attachments', 'ticket-attachments', false);

CREATE POLICY "Authenticated can upload attachments" ON storage.objects
  FOR INSERT WITH CHECK (bucket_id = 'ticket-attachments' AND auth.role() = 'authenticated');

CREATE POLICY "Authenticated can view attachments" ON storage.objects
  FOR SELECT USING (bucket_id = 'ticket-attachments' AND auth.role() = 'authenticated');

CREATE POLICY "Owners/admins can delete attachments" ON storage.objects
  FOR DELETE USING (bucket_id = 'ticket-attachments' AND auth.role() = 'authenticated');

-- 8. Trigger to auto-log ticket history
CREATE OR REPLACE FUNCTION public.log_ticket_changes()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  field TEXT;
  old_val TEXT;
  new_val TEXT;
BEGIN
  FOREACH field IN ARRAY ARRAY['status', 'priority', 'assigned_to', 'category', 'sub_category', 'subject', 'description', 'department', 'resolution_note'] LOOP
    EXECUTE format('SELECT ($1).%I::text, ($2).%I::text', field, field) INTO old_val, new_val USING OLD, NEW;
    IF old_val IS DISTINCT FROM new_val THEN
      INSERT INTO public.ticket_history (ticket_id, field_name, old_value, new_value, changed_by)
      VALUES (NEW.id, field, old_val, new_val, COALESCE(auth.uid(), '00000000-0000-0000-0000-000000000000'));
    END IF;
  END LOOP;
  RETURN NEW;
END;
$$;

CREATE TRIGGER log_ticket_changes_trigger
  AFTER UPDATE ON public.tickets
  FOR EACH ROW EXECUTE FUNCTION public.log_ticket_changes();
