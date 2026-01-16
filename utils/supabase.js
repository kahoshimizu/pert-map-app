import { createClient } from '@supabase/supabase-js'

const supabaseUrl = 'https://yyzhlzkcgpnfzzicmqqy.supabase.co'
const supabaseAnonKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Inl5emhsemtjZ3BuZnp6aWNtcXF5Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3Njg0Nzg1MDIsImV4cCI6MjA4NDA1NDUwMn0.uqNRdQT2EtfUPtGs4vrUcTjmDBnJj6zna5G0kWpgfzM'

export const supabase = createClient(supabaseUrl, supabaseAnonKey)