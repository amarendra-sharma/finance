/* MacroNations AI instructor (Asha) for Finance. Loaded from its own file so replacing index.html cannot remove it.
   Asha is on only for the paid self-study sections (no Finance professor section has her unless its instructor decides,
   in which case that course id is added to `courses`). A signed-in self-study student's own section, and (for the
   administrator) every self-study section, are added to the list after sign-in; the widget re-reads the list, and the
   server still checks each course's own Asha settings (fin_ai_settings).
   The widget code is shared with Microeconomics and loaded from there (text chat, whiteboard, graded-work review).
   It needs window.sb (Supabase client) and window.State ({user, role, currentCourseId, payCourseId, teachCourseId}):
   this console declares both as globals. */
(function () {
  try {
    if (window.__aiInstructorHook) return; window.__aiInstructorHook = true;
    var base = 'https://microeconomics.macronations.com/ai-instructor/';
    var url = 'https://qgelvmefyexyzpwqupev.supabase.co';
    var fn = url + '/functions/v1/fin-ai-instructor';
    var courses = [];   // filled with self-study sections below
    window.AI_INSTRUCTOR_CONFIG = { supabaseUrl: url, functionUrl: fn };
    window.AI_INSTRUCTOR_WIDGET = { courseIds: courses, functionUrl: fn, enrollTable: 'fin_enrollments', courseTable: 'fin_courses' };

    var add = function (id) { if (id && courses.indexOf(id) < 0) courses.push(id); };
    var lastUser = null;
    window.finAshaRefresh = function () {
      try {
        var sb = window.sb, st = window.State;
        if (!sb || !st || !st.user) return;
        lastUser = st.user.id;
        sb.rpc('fin_selfstudy_status').then(function (r) {
          var s = r && r.data; if (s && s.course_id && s.enrollment) add(s.course_id);
        }, function () {});
        if (st.role === 'admin') {
          sb.from('fin_selfstudy_plan').select('course_id').then(function (r) {   // RLS: the administrator sees every row
            ((r && r.data) || []).forEach(function (x) { add(x.course_id); });
          }, function () {});
        }
      } catch (e) {}
    };
    var tries = 0, timer = setInterval(function () {
      tries++;
      try {
        var st = window.State;
        if (st && st.user && st.user.id !== lastUser) window.finAshaRefresh();
        // staff pages look at State.teachCourseId; on a self-study section the administrator opened, that is the section
      } catch (e) {}
      if (tries > 600) clearInterval(timer);   // about 20 minutes; the console also calls finAshaRefresh after payment or scheduling
    }, 2000);

    ['widget.js', 'teach-panel.js'].forEach(function (f) {
      var s = document.createElement('script'); s.type = 'module'; s.src = base + f + '?v=20261101b'; document.head.appendChild(s);
    });
  } catch (e) {}
})();
