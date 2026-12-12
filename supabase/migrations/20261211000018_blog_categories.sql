-- The six blog categories (data only, nothing is deleted).
-- Existing slugs are kept so links keep working; articles stay where they are.
-- Other categories are switched off only when they hold no articles at all.

insert into public.categories (name, slug, short_code, description, seo_title, seo_description, display_order, active) values
  ($gb$AI & Machine Learning$gb$, 'ai-machine-learning', 'AI', $gb$Practical guides on artificial intelligence and machine learning, from core ideas and model basics to building real features with modern tools, written clearly for developers and curious learners.$gb$, $gb$AI & Machine Learning Guides | GreyBox Blog$gb$, $gb$Read practical AI and machine learning guides from GreyBox, covering core concepts, model basics and real projects, written clearly for developers and learners who want to build useful things.$gb$, 1, true),
  ($gb$Web Development$gb$, 'web-development', 'WEB', $gb$Articles on building fast, accessible websites and web applications, covering frontend, backend, databases and tooling, with clear examples drawn from real work at GreyBox.$gb$, $gb$Web Development Articles | GreyBox Blog$gb$, $gb$Explore web development articles from GreyBox on frontend, backend, databases and tooling, with clear examples from real projects for developers who want to build fast and reliable websites.$gb$, 2, true),
  ($gb$Software Engineering$gb$, 'software-engineering', 'SWE', $gb$Insights on writing maintainable software, from architecture and testing to code review, version control and the everyday habits that keep growing codebases healthy and easy to change.$gb$, $gb$Software Engineering Insights | GreyBox Blog$gb$, $gb$Read software engineering insights from GreyBox on architecture, testing, code review and version control, with practical habits that help teams keep growing codebases healthy and easy to change.$gb$, 3, true),
  ($gb$Tutorials & How-to Guides$gb$, 'tutorials', 'TUT', $gb$Step-by-step tutorials and how-to guides that walk through a task from start to finish, with clear explanations so beginners and experienced developers can follow along and finish the work.$gb$, $gb$Tutorials & How-to Guides | GreyBox Blog$gb$, $gb$Follow step-by-step tutorials and how-to guides from GreyBox that walk through real tasks from start to finish, with clear explanations that suit beginners and experienced developers alike.$gb$, 4, true),
  ($gb$Projects & Experiences$gb$, 'projects', 'PRJ', $gb$Honest write-ups of projects built at GreyBox, including what was planned, what went wrong, what was learned and how the final result turned out for the people using it.$gb$, $gb$Projects & Experiences | GreyBox Blog$gb$, $gb$Read honest write-ups of projects built at GreyBox, covering the plan, the problems along the way, the lessons learned and how the finished work turned out for the people who use it.$gb$, 5, true),
  ($gb$Developer Insights$gb$, 'developer-insights', 'DEV', $gb$Opinions and lessons from day-to-day development work, including tools, workflows, career thoughts and mistakes worth avoiding, shared so other developers can learn from our experience.$gb$, $gb$Developer Insights | GreyBox Blog$gb$, $gb$Read developer insights from GreyBox on tools, workflows and lessons from daily development work, including mistakes worth avoiding, shared so other developers can learn from real experience.$gb$, 6, true)
on conflict (slug) do update set
  name = excluded.name, short_code = excluded.short_code,
  description = excluded.description, seo_title = excluded.seo_title,
  seo_description = excluded.seo_description, display_order = excluded.display_order,
  active = true;

update public.categories c set active = false
where c.slug not in ('ai-machine-learning', 'web-development', 'software-engineering', 'tutorials', 'projects', 'developer-insights')
  and not exists (select 1 from public.posts p where p.category_id = c.id);
