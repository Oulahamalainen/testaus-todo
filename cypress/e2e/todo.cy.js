describe('Todo E2E test cases', () => {
  it('TC-TODO-001: Luo tehtävä kaikilla kentillä', () => {
    cy.visit('/', {
      onBeforeLoad(window) {
        window.localStorage.removeItem('todo_tasks_v1');
      },
    });

    cy.get('#topic').type('Testaa tehtävän luonti');
    cy.get('#priority').select('high');
    cy.get('#status').select('in-progress');
    cy.get('#description').type('Tarkista, että kaikki kentät tallentuvat.');
    cy.get('#save-btn').click();

    cy.get('#task-list .task')
      .should('have.length', 1)
      .within(() => {
        cy.get('.title').should('have.text', 'Testaa tehtävän luonti');
        cy.get('.desc').should(
          'have.text',
          'Tarkista, että kaikki kentät tallentuvat.',
        );
        cy.get('.badge').eq(0).should('contain.text', 'High');
        cy.get('.badge').eq(1).should('have.text', 'In progress');
      });

    cy.window().then((window) => {
      const tasks = JSON.parse(window.localStorage.getItem('todo_tasks_v1'));

      expect(tasks).to.have.length(1);
      expect(tasks[0]).to.include({
        topic: 'Testaa tehtävän luonti',
        priority: 'high',
        status: 'in-progress',
        description: 'Tarkista, että kaikki kentät tallentuvat.',
        completed: false,
      });
      expect(tasks[0].id).to.be.a('string').and.not.be.empty;
      expect(tasks[0].createdAt).to.be.a('number');
      expect(tasks[0].updatedAt).to.be.a('number');
    });
  });

  describe('TC-TODO-002: Luo tehtävä pelkällä aiheella', () => {
    it('käyttää oletusarvoja ja jättää kuvauksen tyhjäksi', () => {
      cy.visit('/', {
        onBeforeLoad(window) {
          window.localStorage.removeItem('todo_tasks_v1');
        },
      });

      cy.get('#priority').should('have.value', 'medium');
      cy.get('#status').should('have.value', 'todo');
      cy.get('#description').should('have.value', '');

      cy.get('#topic').type('Tehtävä oletusarvoilla');
      cy.get('#save-btn').click();

      cy.get('#task-list .task')
        .should('have.length', 1)
        .within(() => {
          cy.get('.title').should('have.text', 'Tehtävä oletusarvoilla');
          cy.get('.desc').should('have.text', '');
          cy.get('.badge').eq(0).should('contain.text', 'Medium');
          cy.get('.badge').eq(1).should('have.text', 'To do');
        });

      cy.window().then((window) => {
        const tasks = JSON.parse(window.localStorage.getItem('todo_tasks_v1'));

        expect(tasks).to.have.length(1);
        expect(tasks[0]).to.include({
          topic: 'Tehtävä oletusarvoilla',
          priority: 'medium',
          status: 'todo',
          description: '',
          completed: false,
        });
      });
    });
  });

  describe('TC-TODO-003: Tyhjä aihe', () => {
    it('ei lähetä lomaketta eikä luo tehtävää', () => {
      cy.visit('/', {
        onBeforeLoad(window) {
          window.localStorage.removeItem('todo_tasks_v1');
        },
      });

      cy.get('#save-btn').click();

      cy.get('#topic').should('have.value', '').and('be.focused');
      cy.get('#task-list .task').should('not.exist');
      cy.get('#empty-state').should('be.visible');
      cy.window().then((window) => {
        expect(window.localStorage.getItem('todo_tasks_v1')).to.be.null;
      });
    });
  });

  describe('TC-TODO-004: Pelkistä välilyönneistä koostuva aihe', () => {
    it('ei luo tehtävää ja palauttaa fokuksen aihekenttään', () => {
      cy.visit('/', {
        onBeforeLoad(window) {
          window.localStorage.removeItem('todo_tasks_v1');
        },
      });

      cy.get('#topic').type('   ');
      cy.get('#save-btn').click();

      cy.focused().should('have.id', 'topic');
      cy.get('#task-list .task').should('not.exist');
      cy.get('#empty-state').should('be.visible');
      cy.window().then((window) => {
        expect(window.localStorage.getItem('todo_tasks_v1')).to.be.null;
      });
    });
  });

  describe('TC-TODO-005: Aiheen ja kuvauksen välilyönnit', () => {
    it('poistaa alku- ja loppuvälilyönnit tallennettaessa', () => {
      cy.visit('/', {
        onBeforeLoad(window) {
          window.localStorage.removeItem('todo_tasks_v1');
        },
      });

      cy.get('#topic').type('  Siisti aihe  ');
      cy.get('#description').type('  Siisti kuvaus  ');
      cy.get('#save-btn').click();

      cy.get('#task-list .title').should('have.text', 'Siisti aihe');
      cy.get('#task-list .desc').should('have.text', 'Siisti kuvaus');
      cy.window().then((window) => {
        const [task] = JSON.parse(window.localStorage.getItem('todo_tasks_v1'));
        expect(task.topic).to.equal('Siisti aihe');
        expect(task.description).to.equal('Siisti kuvaus');
      });
    });
  });

  describe('TC-TODO-006: Aiheen pituuden raja-arvot', () => {
    it('hyväksyy 1 ja 120 merkkiä eikä salli 121 merkin syöttämistä', () => {
      const maxLengthTopic = 'x'.repeat(120);

      cy.visit('/', {
        onBeforeLoad(window) {
          window.localStorage.removeItem('todo_tasks_v1');
        },
      });

      cy.get('#topic').type('x');
      cy.get('#save-btn').click();
      cy.get('#topic').type(maxLengthTopic);
      cy.get('#topic').should('have.value', maxLengthTopic);
      cy.get('#save-btn').click();
      cy.get('#topic').type('x'.repeat(121));
      cy.get('#topic').should('have.value', maxLengthTopic);
      cy.get('#task-list .task').should('have.length', 2);

      cy.window().then((window) => {
        const tasks = JSON.parse(window.localStorage.getItem('todo_tasks_v1'));
        expect(tasks.map((task) => task.topic.length)).to.have.members([
          1, 120,
        ]);
      });
    });
  });

  describe('TC-TODO-007: Luo tehtävä tilalla Done', () => {
    it('näyttää tehtävän valmiina ja tarjoaa Undo-painikkeen', () => {
      cy.visit('/', {
        onBeforeLoad(window) {
          window.localStorage.removeItem('todo_tasks_v1');
        },
      });

      cy.get('#topic').type('Valmis heti luonnissa');
      cy.get('#status').select('done');
      cy.get('#save-btn').click();

      cy.get('#task-list .task')
        .should('have.class', 'done')
        .within(() => {
          cy.get('.badge').eq(1).should('have.text', 'Done');
          cy.get('[data-action="complete"]').should('contain.text', 'Undo');
        });
      cy.window().then((window) => {
        const [task] = JSON.parse(window.localStorage.getItem('todo_tasks_v1'));
        expect(task.status).to.equal('done');
        expect(task.completed).to.equal(true);
      });
    });
  });

  describe('TC-TODO-008: Tyhjän tilan teksti', () => {
    it('näyttää, piilottaa ja näyttää tekstin tehtävien määrän mukaan', () => {
      cy.visit('/', {
        onBeforeLoad(window) {
          window.localStorage.removeItem('todo_tasks_v1');
        },
      });

      cy.get('#empty-state').should('be.visible');
      cy.get('#topic').type('Ainoa tehtävä');
      cy.get('#save-btn').click();
      cy.get('#empty-state').should('not.be.visible');

      cy.on('window:confirm', () => true);
      cy.get('#task-list [data-action="delete"]').click();

      cy.get('#task-list .task').should('not.exist');
      cy.get('#empty-state').should('be.visible');
    });
  });

  describe('TC-TODO-009: Tehtävälistan järjestys', () => {
    it('järjestää keskeneräiset ja valmiit prioriteetin ja luontiajan mukaan', () => {
      const tasks = [
        {
          id: 'active-low',
          topic: 'Aktiivinen low',
          priority: 'low',
          status: 'todo',
          description: '',
          completed: false,
          createdAt: 300,
          updatedAt: 300,
        },
        {
          id: 'done-low',
          topic: 'Valmis low',
          priority: 'low',
          status: 'done',
          description: '',
          completed: true,
          createdAt: 600,
          updatedAt: 600,
        },
        {
          id: 'active-high-old',
          topic: 'Aktiivinen high vanha',
          priority: 'high',
          status: 'todo',
          description: '',
          completed: false,
          createdAt: 100,
          updatedAt: 100,
        },
        {
          id: 'done-high-old',
          topic: 'Valmis high vanha',
          priority: 'high',
          status: 'done',
          description: '',
          completed: true,
          createdAt: 400,
          updatedAt: 400,
        },
        {
          id: 'active-medium',
          topic: 'Aktiivinen medium',
          priority: 'medium',
          status: 'in-progress',
          description: '',
          completed: false,
          createdAt: 500,
          updatedAt: 500,
        },
        {
          id: 'active-high-new',
          topic: 'Aktiivinen high uusi',
          priority: 'high',
          status: 'todo',
          description: '',
          completed: false,
          createdAt: 200,
          updatedAt: 200,
        },
        {
          id: 'done-high-new',
          topic: 'Valmis high uusi',
          priority: 'high',
          status: 'done',
          description: '',
          completed: true,
          createdAt: 700,
          updatedAt: 700,
        },
      ];

      cy.visit('/', {
        onBeforeLoad(window) {
          window.localStorage.setItem('todo_tasks_v1', JSON.stringify(tasks));
        },
      });

      cy.get('#task-list .title').then(($titles) => {
        const actualOrder = [...$titles].map((title) => title.textContent);
        expect(actualOrder).to.deep.equal([
          'Aktiivinen high uusi',
          'Aktiivinen high vanha',
          'Aktiivinen medium',
          'Aktiivinen low',
          'Valmis high uusi',
          'Valmis high vanha',
          'Valmis low',
        ]);
      });
    });
  });

  describe('TC-TODO-010: Tehtävän muokkaus', () => {
    it('päivittää olemassa olevan tehtävän luomatta uutta', () => {
      cy.visit('/', {
        onBeforeLoad(window) {
          window.localStorage.removeItem('todo_tasks_v1');
        },
      });

      cy.get('#topic').type('Alkuperäinen aihe');
      cy.get('#description').type('Alkuperäinen kuvaus');
      cy.get('#save-btn').click();
      cy.get('#task-list .task').invoke('attr', 'data-id').as('taskId');
      cy.get('#task-list [data-action="edit"]').click();

      cy.get('#form-title').should('have.text', 'Edit Task');
      cy.get('#save-btn').should('have.text', 'Update Task');
      cy.get('#topic').clear().type('Päivitetty aihe');
      cy.get('#description').clear().type('Päivitetty kuvaus');
      cy.get('#priority').select('high');
      cy.get('#status').select('in-progress');
      cy.get('#save-btn').click();

      cy.get('#task-list .task').should('have.length', 1);
      cy.get('#task-list .title').should('have.text', 'Päivitetty aihe');
      cy.get('@taskId').then((taskId) => {
        cy.get('#task-list .task').should('have.attr', 'data-id', taskId);
        cy.window().then((window) => {
          const [task] = JSON.parse(
            window.localStorage.getItem('todo_tasks_v1'),
          );
          expect(task.id).to.equal(taskId);
          expect(task.topic).to.equal('Päivitetty aihe');
          expect(task.description).to.equal('Päivitetty kuvaus');
          expect(task.priority).to.equal('high');
          expect(task.status).to.equal('in-progress');
        });
      });
    });
  });

  describe('TC-TODO-011: Reset muokkaustilassa', () => {
    it('palauttaa lomakkeen oletuksiin muuttamatta tehtävää', () => {
      cy.visit('/', {
        onBeforeLoad(window) {
          window.localStorage.removeItem('todo_tasks_v1');
        },
      });

      cy.get('#topic').type('Säilyvä tehtävä');
      cy.get('#description').type('Alkuperäinen kuvaus');
      cy.get('#priority').select('high');
      cy.get('#status').select('in-progress');
      cy.get('#save-btn').click();
      cy.get('#task-list [data-action="edit"]').click();
      cy.get('#topic').clear().type('Tallentamaton muutos');
      cy.get('#description').clear().type('Väliaikainen kuvaus');
      cy.get('#priority').select('low');
      cy.get('#status').select('blocked');
      cy.get('#reset-btn').click();

      cy.get('#form-title').should('have.text', 'Create Task');
      cy.get('#save-btn').should('have.text', 'Save Task');
      cy.get('#topic').should('have.value', '');
      cy.get('#description').should('have.value', '');
      cy.get('#priority').should('have.value', 'medium');
      cy.get('#status').should('have.value', 'todo');
      cy.get('#task-list .task').should('have.length', 1);
      cy.get('#task-list .title').should('have.text', 'Säilyvä tehtävä');
      cy.window().then((window) => {
        const [task] = JSON.parse(window.localStorage.getItem('todo_tasks_v1'));
        expect(task).to.include({
          topic: 'Säilyvä tehtävä',
          description: 'Alkuperäinen kuvaus',
          priority: 'high',
          status: 'in-progress',
        });
      });
    });
  });

  describe('TC-TODO-012: Complete', () => {
    it('siirtää tehtävän valmiisiin ja vaihtaa tilan ja painikkeen', () => {
      cy.visit('/', {
        onBeforeLoad(window) {
          window.localStorage.removeItem('todo_tasks_v1');
        },
      });

      cy.get('#topic').type('Valmistettava tehtävä');
      cy.get('#save-btn').click();
      cy.get('#task-list [data-action="complete"]').click();

      cy.get('#task-list .task')
        .should('have.class', 'done')
        .within(() => {
          cy.get('.badge').eq(1).should('have.text', 'Done');
          cy.get('[data-action="complete"]').should('contain.text', 'Undo');
        });
      cy.window().then((window) => {
        const [task] = JSON.parse(window.localStorage.getItem('todo_tasks_v1'));
        expect(task.status).to.equal('done');
        expect(task.completed).to.equal(true);
      });
    });
  });

  describe('TC-TODO-013: Undo', () => {
    it('palauttaa tehtävän To do -tilaan oikeaan järjestykseen', () => {
      const tasks = [
        {
          id: 'low',
          topic: 'Aktiivinen low',
          priority: 'low',
          status: 'todo',
          description: '',
          completed: false,
          createdAt: 1,
          updatedAt: 1,
        },
        {
          id: 'done-medium',
          topic: 'Valmis medium',
          priority: 'medium',
          status: 'done',
          description: '',
          completed: true,
          createdAt: 2,
          updatedAt: 2,
        },
        {
          id: 'high',
          topic: 'Aktiivinen high',
          priority: 'high',
          status: 'todo',
          description: '',
          completed: false,
          createdAt: 3,
          updatedAt: 3,
        },
      ];

      cy.visit('/', {
        onBeforeLoad(window) {
          window.localStorage.setItem('todo_tasks_v1', JSON.stringify(tasks));
        },
      });

      cy.contains('#task-list .task', 'Valmis medium')
        .find('[data-action="complete"]')
        .click();

      cy.get('#task-list .title').then(($titles) => {
        const actualOrder = [...$titles].map((title) => title.textContent);
        expect(actualOrder).to.deep.equal([
          'Aktiivinen high',
          'Valmis medium',
          'Aktiivinen low',
        ]);
      });
      cy.contains('#task-list .task', 'Valmis medium').within(() => {
        cy.get('.badge').eq(1).should('have.text', 'To do');
        cy.get('[data-action="complete"]').should('contain.text', 'Complete');
      });
      cy.contains('#task-list .task', 'Valmis medium').should(
        'not.have.class',
        'done',
      );
    });
  });

  describe('TC-TODO-014: Valmiin tehtävän tilan muokkaus', () => {
    it('poistaa valmiin tilan kun tehtävä päivitetään In progress -tilaan', () => {
      cy.visit('/', {
        onBeforeLoad(window) {
          window.localStorage.removeItem('todo_tasks_v1');
        },
      });

      cy.get('#topic').type('Valmis tehtävä');
      cy.get('#status').select('done');
      cy.get('#save-btn').click();
      cy.get('#task-list [data-action="edit"]').click();
      cy.get('#status').select('in-progress');
      cy.get('#save-btn').click();

      cy.get('#task-list .task')
        .should('not.have.class', 'done')
        .within(() => {
          cy.get('.badge').eq(1).should('have.text', 'In progress');
          cy.get('[data-action="complete"]').should('contain.text', 'Complete');
        });
      cy.window().then((window) => {
        const [task] = JSON.parse(window.localStorage.getItem('todo_tasks_v1'));
        expect(task.status).to.equal('in-progress');
        expect(task.completed).to.equal(false);
      });
    });
  });

  describe('TC-TODO-015: Tehtävän poisto vahvistetaan', () => {
    it('poistaa tehtävän listalta ja localStoragesta', () => {
      cy.visit('/', {
        onBeforeLoad(window) {
          window.localStorage.removeItem('todo_tasks_v1');
        },
      });

      cy.get('#topic').type('Poistettava tehtävä');
      cy.get('#save-btn').click();
      cy.on('window:confirm', () => true);
      cy.get('#task-list [data-action="delete"]').click();

      cy.get('#task-list .task').should('not.exist');
      cy.get('#empty-state').should('be.visible');
      cy.window().then((window) => {
        expect(
          JSON.parse(window.localStorage.getItem('todo_tasks_v1')),
        ).to.deep.equal([]);
      });
    });
  });

  describe('TC-TODO-016: Tehtävän poisto perutaan', () => {
    it('säilyttää tehtävän listalla ja localStoragessa', () => {
      cy.visit('/', {
        onBeforeLoad(window) {
          window.localStorage.removeItem('todo_tasks_v1');
        },
      });

      cy.get('#topic').type('Säilytettävä tehtävä');
      cy.get('#save-btn').click();
      cy.window().then((window) => {
        cy.wrap(JSON.parse(window.localStorage.getItem('todo_tasks_v1'))[0]).as(
          'originalTask',
        );
      });
      cy.on('window:confirm', () => false);
      cy.get('#task-list [data-action="delete"]').click();

      cy.get('#task-list .task').should('have.length', 1);
      cy.get('#task-list .title').should('have.text', 'Säilytettävä tehtävä');
      cy.get('@originalTask').then((originalTask) => {
        cy.window().then((window) => {
          const [storedTask] = JSON.parse(
            window.localStorage.getItem('todo_tasks_v1'),
          );
          expect(storedTask).to.deep.equal(originalTask);
        });
      });
    });
  });

  describe('TC-TODO-17: Tehtävien pysyvyys', () => {
    it('säilyttää luodut, muokatut ja valmiit tehtävät sekä järjestyksen uudelleenlatauksessa', () => {
      cy.visit('/', {
        onBeforeLoad(window) {
          window.localStorage.removeItem('todo_tasks_v1');
        },
      });

      cy.get('#topic').type('Säilyvä tehtävä');
      cy.get('#priority').select('low');
      cy.get('#save-btn').click();
      cy.get('#topic').type('Poistettava tehtävä');
      cy.get('#save-btn').click();
      cy.get('#topic').type('Valmistettava tehtävä');
      cy.get('#save-btn').click();

      cy.contains('#task-list .task', 'Säilyvä tehtävä')
        .find('[data-action="edit"]')
        .click();
      cy.get('#topic').clear().type('Muokattu tehtävä');
      cy.get('#description').type('Päivitetty kuvaus');
      cy.get('#priority').select('high');
      cy.get('#save-btn').click();

      cy.contains('#task-list .task', 'Valmistettava tehtävä')
        .find('[data-action="complete"]')
        .click();
      cy.on('window:confirm', () => true);
      cy.contains('#task-list .task', 'Poistettava tehtävä')
        .find('[data-action="delete"]')
        .click();

      cy.reload();
      cy.get('#task-list .title').then(($titles) => {
        const actualOrder = [...$titles].map((title) => title.textContent);
        expect(actualOrder).to.deep.equal([
          'Muokattu tehtävä',
          'Valmistettava tehtävä',
        ]);
      });
      cy.contains('#task-list .task', 'Muokattu tehtävä')
        .find('.desc')
        .should('have.text', 'Päivitetty kuvaus');
      cy.contains('#task-list .task', 'Valmistettava tehtävä')
        .should('have.class', 'done')
        .find('.badge')
        .eq(1)
        .should('have.text', 'Done');
    });
  });

  describe('TC-TODO-018: localStorage-rakenne', () => {
    it('tallentaa JSON-taulukon tietomallin mukaisilla kentillä ja tyypeillä', () => {
      cy.visit('/', {
        onBeforeLoad(window) {
          window.localStorage.removeItem('todo_tasks_v1');
        },
      });

      cy.get('#topic').type('Rakenteen tarkistus');
      cy.get('#save-btn').click();

      cy.window().then((window) => {
        const tasks = JSON.parse(window.localStorage.getItem('todo_tasks_v1'));
        expect(tasks).to.be.an('array').with.length(1);
        expect(Object.keys(tasks[0]).sort()).to.deep.equal([
          'completed',
          'createdAt',
          'description',
          'id',
          'priority',
          'status',
          'topic',
          'updatedAt',
        ]);
        expect(tasks[0].id).to.be.a('string');
        expect(tasks[0].topic).to.be.a('string');
        expect(tasks[0].priority).to.be.a('string');
        expect(tasks[0].status).to.be.a('string');
        expect(tasks[0].description).to.be.a('string');
        expect(tasks[0].completed).to.be.a('boolean');
        expect(tasks[0].createdAt).to.be.a('number');
        expect(tasks[0].updatedAt).to.be.a('number');
      });
    });
  });

  describe('TC-TODO-019: Rikkinäinen localStorage', () => {
    it('käynnistyy tyhjällä listalla virheellisestä JSON-arvosta huolimatta', () => {
      cy.visit('/', {
        onBeforeLoad(window) {
          window.localStorage.setItem('todo_tasks_v1', '{virheellinen JSON');
        },
      });

      cy.get('#task-list .task').should('not.exist');
      cy.get('#empty-state').should('be.visible');
    });
  });

  describe('TC-TODO-020: XSS-syötteet', () => {
    it('näyttää aiheen ja kuvauksen tekstinä suorittamatta niitä', () => {
      const topic = '<img src=x onerror=window.xssExecuted=true>';
      const description = '<svg onload=window.xssExecuted=true>';

      cy.visit('/', {
        onBeforeLoad(window) {
          window.localStorage.removeItem('todo_tasks_v1');
          window.xssExecuted = false;
        },
      });

      cy.get('#topic').type(topic);
      cy.get('#description').type(description);
      cy.get('#save-btn').click();

      cy.get('#task-list .title').should('have.text', topic);
      cy.get('#task-list .desc').should('have.text', description);
      cy.get('#task-list img, #task-list svg').should('not.exist');
      cy.window().its('xssExecuted').should('equal', false);
    });
  });

  describe('TC-TODO-021: Erikoismerkit ja Unicode', () => {
    it('näyttää ja tallentaa ääkköset, emojit, lainausmerkit ja &-merkin oikein', () => {
      const topic = 'Ääkköset ö ja emoji 😀 "lainaus" & merkki';
      const description = 'Kuvaus: ö, ää, 😀, "teksti" & lisää';

      cy.visit('/', {
        onBeforeLoad(window) {
          window.localStorage.removeItem('todo_tasks_v1');
        },
      });

      cy.get('#topic').invoke('val', topic).trigger('input');
      cy.get('#description').invoke('val', description).trigger('input');
      cy.get('#save-btn').click();

      cy.get('#task-list .title').should('have.text', topic);
      cy.get('#task-list .desc').should('have.text', description);
      cy.window().then((window) => {
        const [task] = JSON.parse(window.localStorage.getItem('todo_tasks_v1'));
        expect(task.topic).to.equal(topic);
        expect(task.description).to.equal(description);
      });
    });
  });

  describe('Priority filter', () => {
    const tasks = [
      {
        id: 'high-task',
        topic: 'High priority task',
        priority: 'high',
        status: 'todo',
        description: '',
        completed: false,
        createdAt: 1,
        updatedAt: 1,
      },
      {
        id: 'medium-task',
        topic: 'Medium priority task',
        priority: 'medium',
        status: 'todo',
        description: '',
        completed: false,
        createdAt: 2,
        updatedAt: 2,
      },
      {
        id: 'low-task',
        topic: 'Low priority task',
        priority: 'low',
        status: 'todo',
        description: '',
        completed: false,
        createdAt: 3,
        updatedAt: 3,
      },
    ];

    it('shows tasks for the selected priority and restores all tasks with All', () => {
      cy.visit('/', {
        onBeforeLoad(window) {
          window.localStorage.removeItem('todo_tasks_v1');
        },
      });

      cy.get('#topic').type('High priority task');
      cy.get('#priority').select('high');
      cy.get('#save-btn').click();
      cy.get('#topic').type('Medium priority task');
      cy.get('#priority').select('medium');
      cy.get('#save-btn').click();
      cy.get('#topic').type('Low priority task');
      cy.get('#priority').select('low');
      cy.get('#save-btn').click();

      cy.get('#task-list .task').should('have.length', 3);

      cy.get('[data-priority-filter="high"]').click();
      cy.get('#task-list .title').should('have.text', 'High priority task');
      cy.get('[data-priority-filter="high"]').should(
        'have.attr',
        'aria-pressed',
        'true',
      );

      cy.get('[data-priority-filter="medium"]').click();
      cy.get('#task-list .title').should('have.text', 'Medium priority task');
      cy.get('[data-priority-filter="low"]').click();
      cy.get('#task-list .title').should('have.text', 'Low priority task');

      cy.get('[data-priority-filter="all"]').click();
      cy.get('#task-list .task').should('have.length', 3);
      cy.get('#task-list .title').then(($titles) => {
        const actualOrder = [...$titles].map((title) => title.textContent);
        expect(actualOrder).to.deep.equal([
          'High priority task',
          'Medium priority task',
          'Low priority task',
        ]);
      });
      cy.get('[data-priority-filter="all"]').should(
        'have.attr',
        'aria-pressed',
        'true',
      );
      cy.window().then((window) => {
        expect(JSON.parse(window.localStorage.getItem('todo_tasks_v1'))).to.have
          .length(3);
      });
    });

    it('shows a message when no tasks match and restores the list when cleared', () => {
      cy.visit('/', {
        onBeforeLoad(window) {
          window.localStorage.setItem(
            'todo_tasks_v1',
            JSON.stringify([tasks[1]]),
          );
        },
      });

      cy.get('[data-priority-filter="high"]').click();
      cy.get('#task-list .task').should('not.exist');
      cy.get('#empty-state')
        .should('be.visible')
        .and('have.text', 'No tasks match this priority.');

      cy.get('[data-priority-filter="all"]').click();
      cy.get('#task-list .title').should('have.text', 'Medium priority task');
      cy.get('#empty-state').should('not.be.visible');
    });
  });
});
