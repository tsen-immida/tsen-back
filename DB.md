```mermaid
erDiagram
    User ||--o{ Player : becomes
    User ||--|| UserStats : has
    User ||--o{ GameRoom : hosts
    User ||--o{ GameHistory : wins
    User ||--o{ Friend : sends_request
    User ||--o{ Friend : receives_request
    GameRoom ||--o{ Player : contains
    GameRoom ||--o{ Round : contains
    GameRoom ||--|| GameHistory : generates
    Player ||--o{ Round : plays_as_player1
    Player ||--o{ Round : plays_as_player2

    User {
        int id PK
        string email UK
        string password
        string nickname UK
        datetime createdAt
        datetime updatedAt
    }

    UserStats {
        int userId PK,FK
        int leftWins
        int leftLosses
        int rightWins
        int rightLosses
        int championships
        int totalGames
        datetime updatedAt
    }

    GameRoom {
        int id PK
        int hostId FK
        int maxUser "default 8"
        boolean isPublic "default true"
        string password "nullable"
        boolean isClosed "default false"
        datetime createdAt
        datetime updatedAt
    }

    Player {
        int userId PK,FK
        int roomId PK,FK
        boolean isReady "default false"
        datetime joinedAt
    }

    Round {
        int id PK
        int roomId FK
        int player1Id FK
        int player2Id FK "nullable"
        int player1Score "nullable"
        int player2Score "nullable"
        int depth "tournament tree level"
        RoundStatus status "PENDING|ONGOING|FINISHED|ABORTED"
        datetime startedAt "nullable"
        datetime finishedAt "nullable"
        datetime createdAt
    }

    GameHistory {
        int id PK
        int roomId UK,FK
        int winnerId FK "nullable"
        datetime startedAt
        datetime finishedAt "nullable"
        int duration "seconds, nullable"
        int totalRounds "default 0"
        GameStatus status "WAITING|IN_PROGRESS|FINISHED|CANCELLED"
        datetime createdAt
    }

    Friend {
        int id PK
        int requesterId FK
        int receiverId FK
        FriendStatus status "PENDING|ACCEPTED|DECLINED|BLOCKED"
        datetime createdAt
        datetime updatedAt
    }
```

## Key Features

### Tournament System

- **GameRoom**: Tournament lobby with configurable bracket size (maxUser)
- **Round**: Individual matches in tournament tree structure
- **Player**: Junction table linking users to rooms with ready status
- **GameHistory**: Complete tournament records with winner tracking

### User Management

- **User**: Core user entity with unique email/nickname
- **UserStats**: Comprehensive statistics tracking wins/losses by position
- **Friend**: Social features with friendship status management

### Tournament Tree Structure

- `depth` field in Round represents tournament bracket level
  - 0 = Final
  - 1 = Semi-final
  - 2 = Quarter-final, etc.
- `player1Id/player2Id` reference Player composite key (userId, roomId)

### Status Management

- **RoundStatus**: PENDING → ONGOING → FINISHED/ABORTED
- **GameStatus**: WAITING → IN_PROGRESS → FINISHED/CANCELLED
- **FriendStatus**: PENDING → ACCEPTED/DECLINED/BLOCKED
