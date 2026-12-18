ROLES = ("shift_worker", "day_worker", "admin")
TEAMS = ("A", "B", "C", "D", "day")
SHIFT_TYPES = ("주간", "야간", "주야", "비번", "휴가")
CARD_STATUSES = ("open", "hold", "done")
PARTICIPANT_ROLES = ("primary", "sub", "support", "overtime")
# 문의사항 진행상태 (작업 042 — 화면 constants/inquiryStatus.ts 와 같은 목록). PR중복은 고르지 않고 예전 기록 표시만.
INQUIRY_STATUS_LABELS = {"completed": "완료", "in_progress": "진행중", "pr_registered": "PR등록", "tracking": "추적관찰"}
INQUIRY_STATUS_LEGACY = {"pr_duplicate": "PR중복"}
TASK_IMPORTANCE = ("high", "normal", "low")
RECIPIENTS_MODES = ("all", "teams", "individual")
NOTIFICATION_TYPES = (
    "new_log", "comment", "mention", "task_assigned",
    "task_overdue", "task_due_soon",
    "card_updated", "card_completed",
    "ack_request", "log_read", "log_acked", "system",
)
