```mermaid
erDiagram
    USER ||--o{ PLAYER : becomes
    GAMEROOM ||--|{ PLAYER : contains
    GAMEROOM ||--|{ ROUND : contains
    PLAYER ||--|{ ROUND : plays
    USER {
        string id PK
        string nickname
        string email
        string pwHash
    }
    PLAYER {
        string userId FK
        string roomId FK
    }
    GAMEROOM {
        string id PK
        string hostId FK
        integer maxUser
    }
    ROUND {
        string id PK
        string roomId FK
        string player1Id FK
        string player2Id FK
        integer status "one of BEFORE, ONGOING, FINISHED"
        string(NULLABLE) winner
    }
```
