
-- Drop and recreate all triggers
DROP TRIGGER IF EXISTS set_sla_deadlines_trigger ON public.tickets;
DROP TRIGGER IF EXISTS log_ticket_changes_trigger ON public.tickets;
DROP TRIGGER IF EXISTS notify_ticket_changes_trigger ON public.tickets;
DROP TRIGGER IF EXISTS notify_new_ticket_trigger ON public.tickets;
DROP TRIGGER IF EXISTS notify_new_comment_trigger ON public.ticket_comments;
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
DROP TRIGGER IF EXISTS update_profiles_updated_at ON public.profiles;
DROP TRIGGER IF EXISTS update_ticket_tasks_updated_at ON public.ticket_tasks;
DROP TRIGGER IF EXISTS update_ticket_solutions_updated_at ON public.ticket_solutions;
DROP TRIGGER IF EXISTS update_knowledge_articles_updated_at ON public.knowledge_articles;
DROP TRIGGER IF EXISTS update_response_templates_updated_at ON public.response_templates;
DROP TRIGGER IF EXISTS update_assets_updated_at ON public.assets;
DROP TRIGGER IF EXISTS update_tickets_updated_at ON public.tickets;

CREATE TRIGGER set_sla_deadlines_trigger
BEFORE INSERT ON public.tickets
FOR EACH ROW EXECUTE FUNCTION public.set_sla_deadlines();

CREATE TRIGGER log_ticket_changes_trigger
AFTER UPDATE ON public.tickets
FOR EACH ROW EXECUTE FUNCTION public.log_ticket_changes();

CREATE TRIGGER notify_ticket_changes_trigger
AFTER UPDATE ON public.tickets
FOR EACH ROW EXECUTE FUNCTION public.notify_ticket_changes();

CREATE TRIGGER notify_new_ticket_trigger
AFTER INSERT ON public.tickets
FOR EACH ROW EXECUTE FUNCTION public.notify_new_ticket();

CREATE TRIGGER notify_new_comment_trigger
AFTER INSERT ON public.ticket_comments
FOR EACH ROW EXECUTE FUNCTION public.notify_new_comment();

CREATE TRIGGER on_auth_user_created
AFTER INSERT ON auth.users
FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

CREATE TRIGGER update_profiles_updated_at
BEFORE UPDATE ON public.profiles
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_ticket_tasks_updated_at
BEFORE UPDATE ON public.ticket_tasks
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_ticket_solutions_updated_at
BEFORE UPDATE ON public.ticket_solutions
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_knowledge_articles_updated_at
BEFORE UPDATE ON public.knowledge_articles
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_response_templates_updated_at
BEFORE UPDATE ON public.response_templates
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_assets_updated_at
BEFORE UPDATE ON public.assets
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_tickets_updated_at
BEFORE UPDATE ON public.tickets
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
