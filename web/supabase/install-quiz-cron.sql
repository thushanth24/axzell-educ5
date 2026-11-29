-- Run as the database project owner after applying the quiz operations migrations.
create extension if not exists pg_cron;

select cron.schedule(
  'scholarship-quiz-coverage',
  '15 */6 * * *',
  $job$
    select quiz_private.prune_quiz_request_data();
    select quiz_private.run_quiz_automation(30, 'cron');
  $job$
);
