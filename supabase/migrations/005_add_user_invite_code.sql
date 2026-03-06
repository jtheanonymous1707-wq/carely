-- Add invite_code column to users table
ALTER TABLE users ADD COLUMN IF NOT EXISTS invite_code TEXT UNIQUE;

-- Function to generate unique alphanumeric code (A-Z, 0-9)
CREATE OR REPLACE FUNCTION generate_unique_user_invite_code() RETURNS TEXT LANGUAGE plpgsql AS $$
DECLARE
    chars TEXT := 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
    new_code TEXT;
    done BOOLEAN;
BEGIN
    LOOP
        new_code := '';
        FOR i IN 1..6 LOOP
            new_code := new_code || substr(chars, floor(random() * length(chars) + 1)::integer, 1);
        END LOOP;
        
        PERFORM 1 FROM users WHERE invite_code = new_code;
        IF NOT FOUND THEN
            RETURN new_code;
        END IF;
    END LOOP;
END;
$$;

-- Trigger function to set invite_code on insert
CREATE OR REPLACE FUNCTION set_user_invite_code_trigger() RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
    IF NEW.invite_code IS NULL THEN
        NEW.invite_code := generate_unique_user_invite_code();
    END IF;
    RETURN NEW;
END;
$$;

-- Trigger
CREATE TRIGGER ensure_user_invite_code
BEFORE INSERT ON users
FOR EACH ROW
EXECUTE FUNCTION set_user_invite_code_trigger();

-- Backfill existing users
UPDATE users SET invite_code = generate_unique_user_invite_code() WHERE invite_code IS NULL;
