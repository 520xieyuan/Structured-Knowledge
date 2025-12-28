from sqlmodel import Session, select, func
from typing import Optional
from datetime import datetime, timedelta

from ..models import ReviewLog, Card


class StatsService:
    """Service for calculating learning statistics."""
    
    def __init__(self, session: Session):
        self.session = session
    
    def get_today_reviewed(self) -> int:
        """Get number of cards reviewed today."""
        today_start = datetime.now().replace(hour=0, minute=0, second=0, microsecond=0)
        today_start_ms = today_start.timestamp() * 1000
        
        count = self.session.exec(
            select(func.count(ReviewLog.id)).where(ReviewLog.reviewed_at >= today_start_ms)
        ).one()
        return count or 0
    
    def get_weekly_reviewed(self) -> int:
        """Get number of cards reviewed this week."""
        week_start = datetime.now() - timedelta(days=7)
        week_start_ms = week_start.timestamp() * 1000
        
        count = self.session.exec(
            select(func.count(ReviewLog.id)).where(ReviewLog.reviewed_at >= week_start_ms)
        ).one()
        return count or 0
    
    def get_streak(self) -> int:
        """Calculate current learning streak (consecutive days with reviews)."""
        today = datetime.now().replace(hour=0, minute=0, second=0, microsecond=0)
        streak = 0
        
        # Check each day backwards
        for i in range(365):  # Max 365 days
            day_start = today - timedelta(days=i)
            day_end = day_start + timedelta(days=1)
            day_start_ms = day_start.timestamp() * 1000
            day_end_ms = day_end.timestamp() * 1000
            
            count = self.session.exec(
                select(func.count(ReviewLog.id)).where(
                    ReviewLog.reviewed_at >= day_start_ms,
                    ReviewLog.reviewed_at < day_end_ms
                )
            ).one()
            
            if count and count > 0:
                streak += 1
            elif i == 0:
                # Today has no reviews yet, that's OK, continue checking
                continue
            else:
                # Streak broken
                break
        
        return streak
    
    def get_mastery_rate(self) -> float:
        """
        Calculate mastery rate as percentage of cards with interval >= 21 days.
        (21 days is considered "mastered" in Anki-style SRS)
        """
        total_active = self.session.exec(
            select(func.count(Card.id)).where(Card.status == "active")
        ).one()
        
        if not total_active or total_active == 0:
            return 0.0
        
        mastered = self.session.exec(
            select(func.count(Card.id)).where(
                Card.status == "active",
                Card.interval >= 21
            )
        ).one()
        
        return round((mastered / total_active) * 100, 1) if mastered else 0.0
    
    def get_total_cards(self) -> int:
        """Get total number of active cards."""
        count = self.session.exec(
            select(func.count(Card.id)).where(Card.status == "active")
        ).one()
        return count or 0
    
    def get_due_today(self) -> int:
        """Get number of cards due for review today."""
        now_ms = datetime.now().timestamp() * 1000
        count = self.session.exec(
            select(func.count(Card.id)).where(
                Card.status == "active",
                Card.next_review_date <= now_ms
            )
        ).one()
        return count or 0
    
    def get_all_stats(self) -> dict:
        """Get all statistics in one call."""
        return {
            "todayReviewed": self.get_today_reviewed(),
            "weeklyReviewed": self.get_weekly_reviewed(),
            "streak": self.get_streak(),
            "masteryRate": self.get_mastery_rate(),
            "totalCards": self.get_total_cards(),
            "dueToday": self.get_due_today(),
        }
