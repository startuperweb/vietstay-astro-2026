-- Drop the search function
DROP FUNCTION IF EXISTS match_knowledge_base;

-- Drop the trigger
DROP TRIGGER IF EXISTS on_knowledge_base_inserted_or_updated ON knowledge_base;

-- Drop the function that generates embeddings
DROP FUNCTION IF EXISTS generate_embedding_for_knowledge_base;

-- Drop the knowledge_base table
DROP TABLE IF EXISTS knowledge_base;
