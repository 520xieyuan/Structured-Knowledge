import pytest
from unittest.mock import MagicMock, AsyncMock, patch
from sqlmodel import Session
from app.services.card_service import CardService
from app.models import Card, CardCreate, KnowledgeOutline
from app.services.ai import GeneratedCard

# Mock Data
MOCK_DECK_ID = "deck-123"
MOCK_OUTLINE_ID = "outline-123"

@pytest.fixture
def mock_session():
    return MagicMock(spec=Session)

@pytest.fixture
def card_service(mock_session):
    return CardService(mock_session)

def test_create_card(card_service, mock_session):
    card_data = CardCreate(
        deck_id=MOCK_DECK_ID,
        front="Question",
        back="Answer",
        tags='["tag1"]'
    )
    
    # Act
    result = card_service.create_card(card_data)
    
    # Assert
    assert result.front == "Question"
    mock_session.add.assert_called_once()
    mock_session.commit.assert_called_once()
    mock_session.refresh.assert_called_once()

@pytest.mark.asyncio
async def test_regenerate_cards_atomic_flow(card_service, mock_session):
    """
    Test that regeneration:
    1. Deletes old cards
    2. Generates new cards via AI
    3. Saves new cards
    """
    # Setup
    mock_outline = KnowledgeOutline(
        id=MOCK_OUTLINE_ID, 
        title="Test Topic", 
        description="Desc", 
        deck_id=MOCK_DECK_ID
    )
    mock_session.get.return_value = mock_outline
    
    mock_generated_cards = [
        GeneratedCard(front="Q1", back="A1", tags=["t1"]),
        GeneratedCard(front="Q2", back="A2", tags=["t2"])
    ]
    
    with patch("app.services.card_service.generate_cards_from_outline", new_callable=AsyncMock) as mock_ai:
        mock_ai.return_value = mock_generated_cards
        
        # Act
        results = await card_service.regenerate_cards_for_node(MOCK_OUTLINE_ID, MOCK_DECK_ID)
        
        # Assert
        # 1. Verify Delete called
        # Note: We can't easily inspect the SQL delete statement object in a mock, 
        # but we can verify session.exec was called.
        assert mock_session.exec.call_count >= 1 
        
        # 2. Verify AI called
        mock_ai.assert_called_once_with("Test Topic", "Desc")
        
        # 3. Verify Add called for new cards (2 cards)
        # add is called 2 times for cards
        assert mock_session.add.call_count == 2
        
        # 4. Verify Commit
        mock_session.commit.assert_called_once()
        
        assert len(results) == 2
        assert results[0].front == "Q1"
