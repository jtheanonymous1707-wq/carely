-- Postgres function + pg_net to call Edge Function
-- Ensure pg_net is enabled in your Supabase project (Database -> Extensions -> net)

CREATE OR REPLACE FUNCTION notify_food_entry_created()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.status = 'analyzing' THEN
    -- Make a call to the edge function using pg_net
    -- Note: This requires the URL and Service Key to be set correctly
    -- For now we use placeholder, user needs to update this or use webhooks
    -- Ideally use Supabase Webhooks or Database Webhooks UI to avoid hardcoding secrets in SQL
    -- But here is the pattern using pg_net if configured:
    /*
    PERFORM net.http_post(
      url := current_setting('app.settings.supabase_url') || '/functions/v1/analyze-food',
      headers := jsonb_build_object(
        'Content-Type', 'application/json',
        'Authorization', 'Bearer ' || current_setting('app.settings.service_role_key')
      ),
      body := jsonb_build_object(
        'entry_id', NEW.id,
        'image_url', NEW.image_url,
        'user_id', NEW.user_id::text
      )
    );
    */
    -- For migration simplicity, we will rely on the CLIENT to call the analysis function, 
    -- OR setup a Database Webhook in the Dashboard manually.
    NULL;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER on_food_entry_insert
AFTER INSERT ON food_entries
FOR EACH ROW EXECUTE FUNCTION notify_food_entry_created();
