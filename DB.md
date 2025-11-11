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
        string followingId FK
    }
    PLAYER {
        string userId FK
        string roomId FK
        boolean ready
    }
    GAMEROOM {
        string id PK
        string hostId FK
        integer maxUser
        boolean public
        boolean closed
    }
    ROUND {
        string id PK
        string roomId FK
        string player1Id FK
        string(NULLABLE) player2Id FK
        integer player1Score
        integer(NULLABLE) player2Score
        integer depth
        integer status "enum status { PENDING=0, ONGOING, FINISHED, ABORTED }"
    }
```
