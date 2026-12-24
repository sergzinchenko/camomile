'use strict';

(() => {
  const greeting = document.querySelector('.greeting');
  const quest = document.querySelector('.quest');
  const play = document.getElementById('play');
  const exit = document.getElementById('exit');
  const hint = document.getElementById('hint');
  const objects = document.getElementById('objects');
  const items = [...objects.querySelectorAll('button')];
  const stage = document.getElementById('stage');
  const riddle = document.getElementById('riddle');
  const tip = document.getElementById('tip');
  const clues = [
    {
      item: 'clock',
      text: 'Весь год иду, а с места не сдвинусь. В полночь меня слушает весь дом.',
      prompt: 'Козочка сторожит подарок. Найдите на картинке отгадку и нажмите на неё.',
      hint: 'Посмотрите под самый конёк крыши.'
    },
    {
      item: 'lantern',
      text: 'На улице живу, в стеклянном домике огонь берегу. Встречаю тех, кто поздно возвращается.',
      prompt: 'Часы найдены! Теперь найдите на картинке второй предмет.',
      hint: 'Ищите тёплый свет слева от красной двери.'
    },
    {
      item: 'key',
      text: 'Зубцы есть, а не кусаюсь. Повернусь разок — и замок откроется.',
      prompt: 'Фонарь зажёгся! Осталось найти третий предмет.',
      hint: 'Приглядитесь к красному шарфу козочки.'
    },
    {
      item: 'gift',
      text: 'Ключ у вас!',
      prompt: 'Нажмите на подарок у копыт козочки.',
      hint: 'Ищите золотую коробку с красным бантом.'
    }
  ];
  let step = 0;

  function render() {
    const clue = clues[step];
    stage.textContent = step < 3 ? 'Загадка ' + (step + 1) + ' из 3' : 'Секрет козочки';
    riddle.textContent = clue?.text ?? 'Подарок, который нельзя завернуть';
    tip.textContent = clue?.prompt ?? 'Козочка долго думала, что вам подарить. И выбрала то, что невозможно положить под ёлку, завернуть в бумагу и перевязать ленточкой. Время. Для себя, для близких, для маленьких радостей и больших мечтаний.';
    for (const button of items) {
      const index = clues.findIndex(c => c.item === button.dataset.item);
      button.disabled = index < step;
      button.classList.toggle('found', index < step);
      button.classList.toggle('highlight', step === 3 && index === step);
    }
    hint.textContent = clue ? 'Подсказка' : 'Ещё раз';
    hint.title = clue ? 'Подсветить нужный предмет на картинке' : 'Начать поиск заново';
    riddle.focus({preventScroll: true});
  }

  play.hidden = false;
  play.onclick = () => {
    step = 0;
    greeting.hidden = true;
    quest.hidden = objects.hidden = false;
    render();
  };
  exit.onclick = () => {
    quest.hidden = objects.hidden = true;
    greeting.hidden = false;
    play.focus({preventScroll: true});
  };
  quest.closest('.cover').addEventListener('keydown', event => {
    if (!quest.hidden && event.key === 'Escape') exit.click();
  });

  hint.onclick = () => {
    const clue = clues[step];
    if (!clue) {
      step = 0;
      render();
      return;
    }
    tip.textContent = clue.hint;
    items.find(b => b.dataset.item === clue.item).classList.add('highlight');
  };

  for (const button of items) {
    button.onclick = () => {
      if (button.dataset.item !== clues[step]?.item) {
        tip.textContent = button.dataset.item === 'gift'
          ? 'Подарок пока заперт. Сначала разгадайте три загадки.'
          : 'Пока не угадали. Попробуйте другой предмет или откройте подсказку.';
        return;
      }
      step++;
      render();
      if (step === clues.length) bloom(button.getBoundingClientRect());
    };
  }
})();
