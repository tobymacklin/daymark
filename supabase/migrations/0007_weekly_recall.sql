-- One Sunday recall per person. period_on is the Sunday it belongs to.
-- An unanswered recall stays on that row until it is answered or the next Sunday replaces it.

alter table memory_reviews add column if not exists period_on date;

create unique index if not exists memory_reviews_weekly_period_idx
  on memory_reviews (user_id, period_on)
  where period_on is not null;
