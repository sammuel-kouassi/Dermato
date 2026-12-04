-- Plusieurs motifs par rendez-vous : liste de codes séparés par des virgules (ex. « acne,taches »).
ALTER TABLE appointments ALTER COLUMN reason TYPE VARCHAR(200);
