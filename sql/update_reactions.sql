-- Update post_likes table to support new reaction types
-- Run this SQL script to update your database

ALTER TABLE post_likes 
MODIFY COLUMN reaction_type ENUM('like', 'love', 'haha', 'wow', 'sad', 'angry') DEFAULT 'like';

-- Update existing records
UPDATE post_likes SET reaction_type = 'like' WHERE reaction_type IN ('useful', 'empathy', 'care') OR reaction_type IS NULL;

