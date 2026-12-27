# Atlas Cloud
Render: build `pip install -r requirements.txt`, start `uvicorn main:app --host 0.0.0.0 --port $PORT`
Env: ATLAS_CLOUD_API_KEY, SUPABASE_URL, SUPABASE_SERVICE_KEY, PROVIDERS=dropbox,
DROPBOX_APP_KEY, DROPBOX_APP_SECRET, DROPBOX_REFRESH_TOKEN
(R2: add r2 to PROVIDERS and set R2_BUCKET, R2_ENDPOINT, R2_KEY_ID, R2_SECRET)
Run schema.sql in Supabase. Never commit keys.
Google Drive: add gdrive to PROVIDERS and set GDRIVE_CLIENT_ID, GDRIVE_CLIENT_SECRET, GDRIVE_REFRESH_TOKEN (scope drive.file)
