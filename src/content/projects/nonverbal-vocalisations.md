---
title: Classifying nonverbal vocalisations
description: A team project comparing a mel-spectrogram CNN with HuBERT embeddings on about 7,000 recordings of nonverbal vocalisations.
order: 1
featured: true
figure: sessions
field: Machine learning
context: Team project
period: '2024'
question: How well can a model classify the sounds of people who speak few or no words?
finding: I worked on an audio classification pipeline. For one participant, our model scored much lower when we tested it on entirely separate recording sessions.
part: I worked on the deep-learning pipeline that compared two ways of representing a sound.
links:
  - label: The ReCANVo dataset
    url: https://doi.org/10.5281/zenodo.5786860
  - label: Our team’s code and experiments
    url: https://github.com/julianrosen/erdos_dl_recanvo_project
---

## Background

People who speak few or no words still communicate with their voices. ReCANVo is a public collection of about 7,000 of these sounds, recorded in everyday settings and labelled by parents or caregivers who knew the person well. The labels include *delighted*, *frustrated* and *request*. Our team wanted to know how well a model could classify the clips from the audio alone.

## My part

This was a group project for the Erdős Institute in 2024. I worked on the deep-learning pipeline that compared two approaches. We trained separate models for individual participants.

## The method

The first approach turned each clip into a mel-spectrogram, an image of how much energy the sound carries at each frequency from one moment to the next. We trained a convolutional neural network (CNN) to classify those images.

The second started from HuBERT, a model that has already learned the patterns of speech from a large body of recordings. We passed each clip through it, kept the numerical summary it produced, called an embedding, and classified that.

## Recording sessions

In the experiment above, we tested a logistic regression classifier on HuBERT embeddings from one participant, P05. We measured macro F1, which gives each label equal weight. The score dropped from 0.6736 to 0.3471 when we looked at sessions missing from training.

One possible explanation is that the model picked up sounds specific to a recording session. We explored adding and removing background noise to investigate that possibility.

## Comparing models

In a separate comparison our team reported 73% test accuracy with HuBERT embeddings and 51% with the mel-spectrogram CNN. These accuracy figures use a different metric from the session experiment above.

## What it can’t tell us

Both figures come from one test set. They don’t show how either model would perform on new voices or in new surroundings, and we did not test them for clinical use.

There is also a limit in the labels themselves. Each one records what a caregiver understood at the time. A model that agrees with the label has classified a sound, which is a smaller claim than knowing what the person meant.
